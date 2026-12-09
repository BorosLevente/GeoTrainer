import { describe, it, expect } from "vitest";
import { buildAttemptRow, canAdvance, clampTime, finishSession, saveAttempt, MAX_TIME_MS, type AttemptRow } from "@/lib/practice/persistence";
import { expectedCountryId, startSession, submitAnswer, summarizeSaved, nextQuestion } from "@/lib/practice/session";
import { friendlyError, classifyError } from "@/lib/errors";
import type { Question } from "@/types";

const Q = (id: string, countryIds: string[]): Question => ({ id, category_id: null, type: "text", prompt: "?", image_url: null, correct_text: "x", accepted_answers: [], explanation: "", difficulty: 1, countryIds, options: [] });

/** In-memory Supabase-utánzat hibainjektálással és az unique(session_id, question_id) szabállyal. */
function fakeDb(opts: { failTimes?: number; failWith?: any; throwTimes?: number } = {}) {
  const store = new Map<string, AttemptRow>(); const sessions: Record<string, any> = { s1: { finished_at: null } };
  let fails = opts.failTimes ?? 0, throws = opts.throwTimes ?? 0; const calls = { attempts: 0, finish: 0 };
  return {
    store, sessions, calls,
    from(table: string) {
      if (table === "attempts") return { upsert: async (row: AttemptRow, o: any) => {
        calls.attempts++;
        if (throws-- > 0) throw new TypeError("Failed to fetch");
        if (fails-- > 0) return { error: opts.failWith ?? { code: "XX000", message: "connection reset by peer at db-internal-7" } };
        const k = `${row.session_id}:${row.question_id}`;
        if (!store.has(k) || !o.ignoreDuplicates) store.set(k, row);
        return { error: null };
      } };
      return {
        update: (patch: any) => ({ eq: (_c: string, id: string) => ({ is: () => ({ select: async () => {
          calls.finish++; if (fails-- > 0) return { data: null, error: { message: "boom" } };
          if (sessions[id].finished_at === null) { Object.assign(sessions[id], patch); return { data: [{ id }], error: null }; }
          return { data: [], error: null };
        } }) }) }),
        select: () => ({ eq: (_c: string, id: string) => ({ maybeSingle: async () => ({ data: { finished_at: sessions[id].finished_at }, error: null }) }) })
      };
    }
  };
}
const answered = (q: Question, text = "x", t = 1200) => { const s = submitAnswer(startSession([q]), text, t); return { s, a: s.answers[0] }; };

describe("válaszmentés", () => {
  it("sikeres mentés után az adatbázisban a helyes sor van", async () => {
    const db = fakeDb(); const q = Q("q1", ["hu"]); const { a } = answered(q);
    const r = await saveAttempt(db, buildAttemptRow("s1", "u1", q, a, "x"));
    expect(r).toEqual({ ok: true }); expect(db.store.get("s1:q1")).toMatchObject({ user_id: "u1", is_correct: true, time_ms: 1200, expected_country_id: "hu" });
  });
  it("adatbázis-hiba esetén hibaeredmény, a belső hibaüzenet NEM szivárog ki", async () => {
    const db = fakeDb({ failTimes: 1 }); const q = Q("q1", ["hu"]); const { a } = answered(q);
    const r = await saveAttempt(db, buildAttemptRow("s1", "u1", q, a, "x"));
    expect(r.ok).toBe(false); if (!r.ok) { expect(r.error).not.toMatch(/db-internal|connection reset/); expect(r.error).toMatch(/nem sikerült/); }
    expect(db.store.size).toBe(0);
  });
  it("hálózati kivétel hibaeredménnyé alakul (nem dobódik tovább), majd az újrapróbálás sikeres", async () => {
    const db = fakeDb({ throwTimes: 1 }); const q = Q("q1", ["hu"]); const { a } = answered(q); const row = buildAttemptRow("s1", "u1", q, a, "x");
    const r1 = await saveAttempt(db, row);
    expect(r1.ok).toBe(false); if (!r1.ok) expect(r1.error).toMatch(/Hálózati hiba/);
    expect(await saveAttempt(db, row)).toEqual({ ok: true }); expect(db.store.size).toBe(1);
  });
  it("duplikált mentés (újrapróbálás után is) egyetlen sort eredményez, az első érték megmarad", async () => {
    const db = fakeDb(); const q = Q("q1", ["hu"]); const { a } = answered(q);
    const row = buildAttemptRow("s1", "u1", q, a, "x");
    await saveAttempt(db, row); await saveAttempt(db, { ...row, is_correct: false, time_ms: 1 });
    expect(db.store.size).toBe(1); expect(db.store.get("s1:q1")!.is_correct).toBe(true);
  });
  it("a lejárt munkamenetet felismeri és külön jelzi", async () => {
    const db = fakeDb({ failTimes: 1, failWith: { status: 401, message: "JWT expired", code: "PGRST301" } }); const q = Q("q1", ["hu"]); const { a } = answered(q);
    const r = await saveAttempt(db, buildAttemptRow("s1", "u1", q, a, "x"));
    expect(r).toMatchObject({ ok: false, authExpired: true }); if (!r.ok) expect(r.error).toMatch(/lejárt/);
  });
  it("a felület csak mentett válasz után enged továbblépni", () => {
    expect(canAdvance("saved")).toBe(true);
    for (const s of ["saving", "failed", undefined] as const) expect(canAdvance(s)).toBe(false);
  });
  it("a statisztika csak az elmentett válaszokból készül (helyi, de nem mentett válasz nem számít)", () => {
    let s = startSession([Q("a", ["hu"]), Q("b", ["hu"])]);
    s = submitAnswer(s, "x", 1000); s = nextQuestion(s); s = submitAnswer(s, "rossz", 3000);
    expect(summarizeSaved(s, new Set(["a"]))).toEqual({ total: 1, correct: 1, wrong: 0, accuracy: 1, avgTimeMs: 1000 });
    expect(summarizeSaved(s, new Set())).toMatchObject({ total: 0, accuracy: 0, avgTimeMs: 0 });
  });
});

describe("válaszidő és az érintett ország", () => {
  it("a válaszidő nemnegatív egész és korlátos (hamis adat ellen)", () => {
    expect(clampTime(-5)).toBe(0); expect(clampTime(1234.6)).toBe(1235); expect(clampTime(Number.NaN)).toBe(0);
    expect(clampTime(9e9)).toBe(MAX_TIME_MS); expect(clampTime(Infinity)).toBe(0);
  });
  it("több országhoz tartozó kérdésnél az érintett ország NEM az első (null)", () => {
    expect(expectedCountryId(Q("q", ["hu", "jp"]))).toBeNull();
    expect(expectedCountryId(Q("q", ["hu"]))).toBe("hu");
    expect(expectedCountryId(Q("q", []))).toBeNull();
    const q = Q("q", ["hu", "jp"]); const { a } = answered(q);
    expect(buildAttemptRow("s", "u", q, a, "x").expected_country_id).toBeNull();
  });
});

describe("munkamenet lezárása", () => {
  it("finished_at beállítódik; ismételt lezárás nem írja felül", async () => {
    const db = fakeDb(); const t1 = new Date("2026-01-01T10:00:00Z"), t2 = new Date("2026-01-01T11:00:00Z");
    expect(await finishSession(db, "s1", t1)).toEqual({ ok: true });
    expect(db.sessions.s1.finished_at).toBe(t1.toISOString());
    await finishSession(db, "s1", t2); expect(db.sessions.s1.finished_at).toBe(t1.toISOString());
  });
  it("sikertelen lezárás jelezve van, újrapróbálható", async () => {
    const db = fakeDb({ failTimes: 1 });
    expect((await finishSession(db, "s1")).ok).toBe(false);
    expect((await finishSession(db, "s1")).ok).toBe(true); expect(db.sessions.s1.finished_at).not.toBeNull();
  });
});

describe("hibaüzenetek", () => {
  it("magyar, érthető és nem szivárogtat belső részletet", () => {
    const secret = { code: "XX000", message: 'relation "public.attempts" violates something at /var/lib/postgres' };
    expect(friendlyError(secret)).not.toMatch(/relation|postgres|attempts/);
    expect(friendlyError({ code: "42501", message: "new row violates row-level security policy" })).toBe("Ehhez nincs jogosultságod.");
    expect(friendlyError({ code: "23505", message: "duplicate key" })).toMatch(/már létezik/);
    expect(friendlyError({ code: "23503", message: "fk" })).toMatch(/kapcsolódik/);
    expect(friendlyError(new TypeError("Failed to fetch"))).toMatch(/Hálózati hiba/);
    expect(classifyError({ status: 401, message: "x" })).toBe("auth");
  });
  it("a szándékos [geo] validációs üzenet megjelenik, előtag nélkül", () => {
    expect(friendlyError({ code: "P0001", message: "[geo] Pontosan egy helyes válaszlehetőség kell." })).toBe("Pontosan egy helyes válaszlehetőség kell.");
  });
});
