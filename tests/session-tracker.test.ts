import { describe, it, expect, vi, afterEach } from "vitest";
import { SessionTracker } from "@/lib/practice/tracker";
import { finishSession, type AttemptRow } from "@/lib/practice/persistence";
import { createFakeSupabase } from "./helpers/fake-supabase";

const row = (sid: string, qid: string, over: Partial<AttemptRow> = {}): AttemptRow => ({
  session_id: sid, user_id: "u1", question_id: qid, expected_country_id: "hu", chosen_country_id: null,
  answer_text: "x", is_correct: true, time_ms: 1000, ...over
});
/** Ugyanaz a lépéssor, mint a PracticeClient.answer(): submit → (regisztrálva) → save. */
async function answerAndSave(t: SessionTracker, db: ReturnType<typeof createFakeSupabase>, sid: string, qid: string) {
  const sub = await t.submit(qid, async () => row(sid, qid));
  const saved = sub.kind === "registered" ? await t.save(db.client, qid) : null;
  return { sub, saved };
}
function setup(sid = "s1") {
  const db = createFakeSupabase(); db.addSession(sid);
  const t = new SessionTracker(); t.begin(sid);
  return { db, t };
}
const deferred = <T,>() => { let resolve!: (v: T) => void; const promise = new Promise<T>((r) => { resolve = r; }); return { promise, resolve }; };

afterEach(() => { vi.useRealTimers(); });

describe("válaszmentés és újrapróbálás", () => {
  it("1) sikeres mentés után a várakozó válasz eltávolításra kerül", async () => {
    const { db, t } = setup();
    const { sub, saved } = await answerAndSave(t, db, "s1", "q1");
    expect(sub.kind).toBe("registered"); expect(saved).toEqual({ kind: "saved" });
    expect(t.pendingCount).toBe(0); expect(t.hasUnsaved).toBe(false); expect(t.pendingRow("q1")).toBeUndefined();
    expect(t.statusOf("q1")).toBe("saved"); expect(db.attempts.get("s1:q1")).toMatchObject({ question_id: "q1", user_id: "u1" });
  });

  it("2) sikertelen mentés után a válasz megmarad a memóriában, magyar hibaüzenettel", async () => {
    const { db, t } = setup(); db.failAttempts(1);
    const { saved } = await answerAndSave(t, db, "s1", "q1");
    expect(saved?.kind).toBe("failed");
    if (saved?.kind === "failed") { expect(saved.error).toMatch(/nem sikerült/); expect(saved.error).not.toMatch(/db-internal|connection reset/); }
    expect(t.pendingCount).toBe(1); expect(t.pendingRow("q1")).toEqual(row("s1", "q1"));
    expect(t.statusOf("q1")).toBe("failed"); expect(t.hasUnsaved).toBe(true); expect(db.attempts.size).toBe(0);
  });

  it("2b) hálózati kivételnél is megmarad a válasz, és hálózati hibaüzenetet kap a felhasználó", async () => {
    const { db, t } = setup(); db.throwOnAttempts(1);
    const { saved } = await answerAndSave(t, db, "s1", "q1");
    expect(saved?.kind).toBe("failed"); if (saved?.kind === "failed") expect(saved.error).toMatch(/Hálózati hiba/);
    expect(t.pendingCount).toBe(1);
  });

  it("3) sikertelen mentés után a mentés újrapróbálható (többszöri hiba után is)", async () => {
    const { db, t } = setup(); db.failAttempts(2);
    await answerAndSave(t, db, "s1", "q1");
    expect((await t.save(db.client, "q1")).kind).toBe("failed"); expect(t.pendingCount).toBe(1);
    expect(await t.save(db.client, "q1")).toEqual({ kind: "saved" });
    expect(t.pendingCount).toBe(0); expect(t.statusOf("q1")).toBe("saved"); expect(db.attempts.size).toBe(1);
  });

  it("4) újrapróbálás után nem keletkezik duplikált rekord (elveszett szerverválasz esetén sem)", async () => {
    const { db, t } = setup(); db.loseAttemptResponses(1); // a sor megíródik, de a kliens hibát lát
    const { saved } = await answerAndSave(t, db, "s1", "q1");
    expect(saved?.kind).toBe("failed"); expect(db.attempts.size).toBe(1); expect(t.pendingCount).toBe(1);
    expect(await t.save(db.client, "q1")).toEqual({ kind: "saved" });
    expect(db.attempts.size).toBe(1); expect(db.calls.attempts).toBe(2);
  });

  it("4b) párhuzamos újrapróbálás (dupla kattintás) csak egy kérést indít", async () => {
    const { db, t } = setup(); db.failAttempts(1);
    await answerAndSave(t, db, "s1", "q1");
    const gate = db.holdNextAttempt();
    const first = t.save(db.client, "q1"); const second = await t.save(db.client, "q1");
    expect(second).toEqual({ kind: "skipped" }); gate.release();
    expect(await first).toEqual({ kind: "saved" }); expect(db.calls.attempts).toBe(2); expect(db.attempts.size).toBe(1);
  });

  it("már mentett választ nem küld el újra", async () => {
    const { db, t } = setup(); await answerAndSave(t, db, "s1", "q1");
    expect(await t.save(db.client, "q1")).toEqual({ kind: "skipped" }); expect(db.calls.attempts).toBe(1);
  });
});

describe("busy zárolás és munkamenetek", () => {
  it("5) a busy sikeres beküldés és mentés után visszaáll", async () => {
    const { db, t } = setup(); const d = deferred<AttemptRow>();
    const p = t.submit("q1", () => d.promise);
    expect(t.busy).toBe(true);
    d.resolve(row("s1", "q1")); expect((await p).kind).toBe("registered");
    expect(t.busy).toBe(false);
    await t.save(db.client, "q1"); expect(t.busy).toBe(false);
  });

  it("5b) párhuzamos (dupla) beküldés alatt a második elutasított, az első egyetlen sort regisztrál", async () => {
    const { t } = setup(); const d = deferred<AttemptRow>();
    const first = t.submit("q1", () => d.promise);
    expect((await t.submit("q1", async () => row("s1", "q1"))).kind).toBe("rejected");
    expect((await t.submit("q2", async () => row("s1", "q2"))).kind).toBe("rejected"); // más kérdés sem megy át a beküldés alatt
    d.resolve(row("s1", "q1")); expect((await first).kind).toBe("registered"); expect(t.pendingCount).toBe(1);
  });

  it("6) a busy sikertelen mentés után is false, a kérdés mégsem válaszolható meg újra, a mentés újrapróbálható", async () => {
    const { db, t } = setup(); db.failAttempts(1);
    const { saved } = await answerAndSave(t, db, "s1", "q1");
    expect(saved?.kind).toBe("failed");
    expect(t.busy).toBe(false);
    expect((await t.submit("q1", async () => row("s1", "q1", { is_correct: false }))).kind).toBe("rejected"); // nincs dupla válasz
    expect(t.pendingRow("q1")?.is_correct).toBe(true); // az eredeti válasz marad
    expect(await t.save(db.client, "q1")).toEqual({ kind: "saved" });
  });

  it("6b) a prepare kivétele (pl. hálózati hiba a felhasználó lekérdezésekor) is feloldja a zárolást, és újra lehet próbálni", async () => {
    const { db, t } = setup();
    const out = await t.submit("q1", async () => { throw new TypeError("Failed to fetch"); });
    expect(out.kind).toBe("error"); expect(t.busy).toBe(false); expect(t.pendingCount).toBe(0);
    const again = await answerAndSave(t, db, "s1", "q1");
    expect(again.saved).toEqual({ kind: "saved" });
  });

  it("6c) ha nincs mit regisztrálni (prepare → null, pl. lejárt munkamenet), a zárolás feloldódik", async () => {
    const { t } = setup();
    expect((await t.submit("q1", async () => null)).kind).toBe("rejected"); expect(t.busy).toBe(false);
    expect((await t.submit("q1", async () => row("s1", "q1"))).kind).toBe("registered");
  });

  it("7) új munkamenet indításakor nincs régi kérdéshez kötött zárolás, és a régi beküldés késői lezárása sem írja felül az újat", async () => {
    const db = createFakeSupabase(); db.addSession("s1"); db.addSession("s2");
    const t = new SessionTracker(); t.begin("s1");
    const old = deferred<AttemptRow>(); const oldP = t.submit("q-last", () => old.promise);
    expect(t.busy).toBe(true);
    t.begin("s2"); // új munkamenet
    expect(t.busy).toBe(false);
    const fresh = deferred<AttemptRow>(); const freshP = t.submit("q-last", () => fresh.promise); // ugyanaz a kérdés, új munkamenet
    expect(t.busy).toBe(true);
    old.resolve(row("s1", "q-last")); expect((await oldP).kind).toBe("stale");
    expect(t.busy).toBe(true); // a régi beküldés finally-ja nem oldotta fel az új munkamenet zárolását
    expect(t.pendingCount).toBe(0);
    fresh.resolve(row("s2", "q-last")); expect((await freshP).kind).toBe("registered");
    expect(t.busy).toBe(false);
  });

  it("8) azonos kérdésazonosító két külön munkamenetben helyesen kezelhető (a régi hiba: a 'busy' a kérdésazonosítón maradt)", async () => {
    const db = createFakeSupabase(); db.addSession("s1"); db.addSession("s2");
    const t = new SessionTracker();
    t.begin("s1"); expect((await answerAndSave(t, db, "s1", "q-last")).saved).toEqual({ kind: "saved" });
    expect((await t.submit("q-last", async () => row("s1", "q-last"))).kind).toBe("rejected"); // ugyanabban a munkamenetben nem duplikálható
    t.begin("s2"); expect(t.busy).toBe(false);
    const second = await answerAndSave(t, db, "s2", "q-last");
    expect(second.sub.kind).toBe("registered"); expect(second.saved).toEqual({ kind: "saved" });
    expect([...db.attempts.keys()].sort()).toEqual(["s1:q-last", "s2:q-last"]);
  });

  it("a másik munkamenethez tartozó sor nem regisztrálható", async () => {
    const { t } = setup("s1");
    expect((await t.submit("q1", async () => row("s2", "q1"))).kind).toBe("rejected"); expect(t.pendingCount).toBe(0);
  });

  it("egy lecserélt munkamenet késői mentési eredménye nem írja felül az újat", async () => {
    const db = createFakeSupabase(); db.addSession("s1"); db.addSession("s2");
    const t = new SessionTracker(); t.begin("s1");
    await t.submit("q1", async () => row("s1", "q1"));
    const gate = db.holdNextAttempt(); const late = t.save(db.client, "q1");
    t.begin("s2"); gate.release();
    expect((await late).kind).toBe("stale"); expect(t.pendingCount).toBe(0); expect(t.statusOf("q1")).toBeUndefined();
  });
});

describe("megszakítás védelme", () => {
  it("9) folyamatban lévő mentés mellett a megszakítás blokkolt, a lezárás nem indul, a válasz nem vész el", async () => {
    const { db, t } = setup(); await t.submit("q1", async () => row("s1", "q1"));
    const gate = db.holdNextAttempt(); const saving = t.save(db.client, "q1");
    expect(t.isSaving).toBe(true); expect(t.abortGuard()).toBe("saving");
    expect((await t.finish(db.client)).kind).toBe("blocked"); expect(db.calls.finishUpdate).toBe(0);
    expect(t.pendingRow("q1")).toBeDefined();
    gate.release(); await saving;
    expect(t.abortGuard()).toBe("ok");
  });

  it("9b) sikertelen mentés után a megszakítás 'unsaved' védelmet kap; a lezárás nem engedett; a válasz megmarad", async () => {
    const { db, t } = setup(); db.failAttempts(1); await answerAndSave(t, db, "s1", "q1");
    expect(t.abortGuard()).toBe("unsaved");
    expect((await t.finish(db.client)).kind).toBe("blocked"); expect(db.sessions.get("s1")!.finished_at).toBeNull();
    expect(t.pendingRow("q1")).toBeDefined();
    await t.save(db.client, "q1"); expect(t.abortGuard()).toBe("ok");
  });

  it("9c) beküldés közben (a sor regisztrálása előtt) is blokkolt a megszakítás", async () => {
    const { t } = setup(); const d = deferred<AttemptRow>(); const p = t.submit("q1", () => d.promise);
    expect(t.abortGuard()).toBe("saving"); d.resolve(row("s1", "q1")); await p; expect(t.abortGuard()).toBe("unsaved");
  });

  it("komponens-eltávolításkor a mentetlen sorok utolsó, idempotens mentési kísérletet kapnak", async () => {
    const { db, t } = setup(); db.failAttempts(1); await answerAndSave(t, db, "s1", "q1");
    t.flushPending(db.client); await vi.waitFor(() => expect(db.attempts.size).toBe(1));
    t.flushPending(db.client); await new Promise((r) => setTimeout(r, 0)); expect(db.attempts.size).toBe(1);
  });
});

describe("munkamenet lezárása", () => {
  it("10) sikertelen lezárás után a frontend nem jelzi sikeresnek; a válaszok megmaradnak, a finished_at üres", async () => {
    const { db, t } = setup(); await answerAndSave(t, db, "s1", "q1"); db.failFinish(1);
    const out = await t.finish(db.client);
    expect(out.kind).toBe("failed"); if (out.kind === "failed") { expect(out.error).toMatch(/lezárása nem sikerült/); expect(out.error).not.toMatch(/boom|internal/); }
    expect(t.finishState).toBe("failed"); expect(t.finishState).not.toBe("saved");
    expect(db.sessions.get("s1")!.finished_at).toBeNull(); expect(db.attempts.size).toBe(1);
  });

  it("10b) ha az UPDATE hiba nélkül 0 sort érint (RLS), az sem számít sikeres lezárásnak", async () => {
    const { db, t } = setup(); db.setFinishSilentNoop(true);
    const out = await t.finish(db.client);
    expect(out.kind).toBe("failed"); expect(t.finishState).toBe("failed"); expect(db.sessions.get("s1")!.finished_at).toBeNull();
  });

  it("10c) hálózati kivétel lezárás közben hibaeredmény, nem kezeletlen kivétel", async () => {
    const { db, t } = setup(); const spy = vi.spyOn(db.client, "from").mockImplementationOnce(() => { throw new TypeError("Failed to fetch"); });
    const out = await t.finish(db.client); spy.mockRestore();
    expect(out.kind).toBe("failed"); if (out.kind === "failed") expect(out.error).toMatch(/Hálózati hiba/);
    expect(t.finishState).toBe("failed");
  });

  it("11) sikertelen lezárás után a művelet újrapróbálható, a válaszok közben nem vesznek el", async () => {
    const { db, t } = setup(); await answerAndSave(t, db, "s1", "q1"); db.failFinish(2);
    expect((await t.finish(db.client)).kind).toBe("failed"); expect((await t.finish(db.client)).kind).toBe("failed");
    expect((await t.finish(db.client)).kind).toBe("finished");
    expect(t.finishState).toBe("saved"); expect(db.sessions.get("s1")!.finished_at).not.toBeNull(); expect(db.attempts.size).toBe(1);
  });

  it("11b) sikertelen lezárás után a munkamenet még nyitott: új válasz menthető", async () => {
    const { db, t } = setup(); db.failFinish(1); await t.finish(db.client);
    expect((await answerAndSave(t, db, "s1", "q2")).saved).toEqual({ kind: "saved" });
  });

  it("12) sikeres lezárás után a finished_at megfelelően frissül, ismételt lezárás nem írja felül és nem küld kérést", async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2026-03-01T10:00:00Z"));
    const { db, t } = setup(); await answerAndSave(t, db, "s1", "q1");
    expect((await t.finish(db.client)).kind).toBe("finished");
    expect(db.sessions.get("s1")!.finished_at).toBe("2026-03-01T10:00:00.000Z"); expect(t.finishState).toBe("saved");
    vi.setSystemTime(new Date("2026-03-01T11:00:00Z"));
    expect((await t.finish(db.client)).kind).toBe("already");
    expect(db.sessions.get("s1")!.finished_at).toBe("2026-03-01T10:00:00.000Z"); expect(db.calls.finishUpdate).toBe(1);
  });

  it("12b) dupla lezárási kérés (gyors dupla kattintás) egyetlen adatbázis-kérést indít", async () => {
    const { db, t } = setup(); const gate = db.holdNextFinish();
    const a = t.finish(db.client); const b = await t.finish(db.client);
    expect(b).toEqual({ kind: "skipped" }); gate.release();
    expect((await a).kind).toBe("finished"); expect(db.calls.finishUpdate).toBe(1);
  });

  it("lezárás alatt és után nem küldhető be új válasz (az RLS a lezárt munkamenetbe amúgy sem engedne)", async () => {
    const { db, t } = setup(); const gate = db.holdNextFinish(); const fin = t.finish(db.client);
    expect((await t.submit("q9", async () => row("s1", "q9"))).kind).toBe("rejected");
    gate.release(); await fin;
    expect((await t.submit("q9", async () => row("s1", "q9"))).kind).toBe("rejected");
  });

  it("a lezárás eredménye egy közben lecserélt munkamenetre nem hat", async () => {
    const db = createFakeSupabase(); db.addSession("s1"); db.addSession("s2");
    const t = new SessionTracker(); t.begin("s1"); const gate = db.holdNextFinish(); const fin = t.finish(db.client);
    t.begin("s2"); gate.release();
    expect((await fin).kind).toBe("stale"); expect(t.finishState).toBe("idle");
  });
});

describe("finishSession – a siker adatbázis-visszaigazoláson alapul", () => {
  it("már lezárt (máshol lezárt) munkamenet: nincs 0 sor miatti téves hiba", async () => {
    const db = createFakeSupabase(); db.addSession("s1"); db.sessions.get("s1")!.finished_at = "2026-01-01T00:00:00.000Z";
    expect(await finishSession(db.client, "s1")).toEqual({ ok: true }); expect(db.sessions.get("s1")!.finished_at).toBe("2026-01-01T00:00:00.000Z");
  });
  it("nem létező munkamenet: hiba, nem sikeres lezárás", async () => {
    const db = createFakeSupabase(); expect((await finishSession(db.client, "nincs")).ok).toBe(false);
  });
});
