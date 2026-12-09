import { finishSession, saveAttempt, type AttemptRow, type PersistClient, type SaveStatus } from "./persistence";

/**
 * A gyakorlási munkamenet mentési állapota (React-független, ezért tesztelhető).
 * Ez a PracticeClient korábbi `rows` / `busy` ref-jeinek kiemelt, javított változata – nem új állapotkezelő rendszer.
 *
 * Alapelvek:
 *  - a mentésre váró sor CSAK sikeres mentés után törlődik (hiba esetén megmarad, újrapróbálható);
 *  - a zárolás (busy) csak a "kattintás → sor regisztrálva" szakaszt fedi, és mindig felszabadul (try/finally a hívónál);
 *  - a kérdés "megválaszolva" jelölése munkamenet-azonosítóval együtt él, így két munkamenet azonos kérdésazonosítója nem ütközik;
 *  - minden aszinkron eredményt a "generáció" ellenőriz: egy már lecserélt munkamenet késő válasza nem írhat az újba.
 */

export type FinishState = "idle" | "saving" | "saved" | "failed";
export type SaveOutcome =
  | { kind: "saved" }
  | { kind: "failed"; error: string; authExpired: boolean }
  | { kind: "skipped" } // nincs mit menteni (már mentett), vagy ugyanennek a kérdésnek a mentése már folyamatban van
  | { kind: "stale" }; // közben másik munkamenet indult / a munkamenet törlődött
export type FinishOutcome =
  | { kind: "finished" }
  | { kind: "already" } // a kliens már sikeresen lezárta; nem küldünk újabb kérést
  | { kind: "failed"; error: string; authExpired: boolean }
  | { kind: "blocked" } // mentetlen/folyamatban lévő válasz miatt nem szabad lezárni
  | { kind: "skipped" } // nincs munkamenet, vagy a lezárás már folyamatban van
  | { kind: "stale" };
export type LeaveGuard = "ok" | "saving" | "unsaved";
export type SubmitOutcome =
  | { kind: "registered" } // a válasz mentésre váró sorként be van jegyezve – jöhet a save()
  | { kind: "rejected" } // zárolt/már megválaszolt/lezárt munkamenet, vagy a prepare nem adott sort
  | { kind: "stale" } // közben másik munkamenet indult
  | { kind: "error"; error: unknown }; // a prepare kivételt dobott (pl. hálózati hiba a felhasználó lekérdezésekor)

export class SessionTracker {
  private gen = 0;
  private sid: string | null = null;
  private pending = new Map<string, AttemptRow>();
  private status = new Map<string, SaveStatus>();
  private inflight = new Set<string>();
  private submitted = new Set<string>();
  private busyFlag = false;
  private fin: FinishState = "idle";

  get sessionId(): string | null { return this.sid; }
  /** Igaz, amíg egy válasz beküldése (kattintástól a sor regisztrálásáig) folyamatban van. */
  get busy(): boolean { return this.busyFlag; }
  get finishState(): FinishState { return this.fin; }
  get pendingCount(): number { return this.pending.size; }
  get hasUnsaved(): boolean { return this.pending.size > 0; }
  get isSaving(): boolean { return this.inflight.size > 0; }
  statuses(): Record<string, SaveStatus> { return Object.fromEntries(this.status); }
  statusOf(questionId: string): SaveStatus | undefined { return this.status.get(questionId); }
  pendingRow(questionId: string): AttemptRow | undefined { return this.pending.get(questionId); }

  /** Új munkamenet: minden korábbi állapot (sorok, zárolás, "megválaszolt" jelölések) törlődik. */
  begin(sessionId: string): void {
    this.clear();
    this.sid = sessionId;
  }

  /** Teljes törlés (csak biztonságos helyzetben hívandó – lásd abortGuard). */
  clear(): void {
    this.gen++;
    this.sid = null;
    this.pending.clear(); this.status.clear(); this.inflight.clear(); this.submitted.clear();
    this.busyFlag = false; this.fin = "idle";
  }

  /**
   * Egy válasz beküldése: zárol, elkészítteti a mentési sort (`prepare`), regisztrálja, és MINDEN kimenetnél
   * (siker, elutasítás, kivétel) feloldja a zárolást. A mentést (save) a hívó indítja a "registered" eredmény után.
   * Párhuzamos/dupla beküldés, már megválaszolt kérdés, ill. lezárás alatt/után a beküldés elutasított.
   * A `prepare` null-t adhat, ha nincs mit regisztrálni (pl. lejárt munkamenet, duplikáció).
   */
  async submit(questionId: string, prepare: () => Promise<AttemptRow | null>): Promise<SubmitOutcome> {
    if (!this.sid || this.busyFlag || this.submitted.has(questionId) || this.fin === "saving" || this.fin === "saved") return { kind: "rejected" };
    const gen = this.gen;
    this.busyFlag = true;
    try {
      const row = await prepare();
      if (gen !== this.gen) return { kind: "stale" };
      if (!row) return { kind: "rejected" };
      return this.registerAnswer(questionId, row) ? { kind: "registered" } : { kind: "rejected" };
    } catch (error) {
      return { kind: "error", error };
    } finally {
      // Csak a saját munkamenetünk zárolását oldjuk fel; egy újabb munkamenet zárolását nem írhatjuk felül.
      if (gen === this.gen) this.busyFlag = false;
    }
  }

  /** A választ mentésre váró sorként regisztrálja. Hamis, ha a kérdésre már válaszoltak ebben a munkamenetben, vagy a sor másik munkamenethez tartozik. */
  private registerAnswer(questionId: string, row: AttemptRow): boolean {
    if (!this.sid || row.session_id !== this.sid || row.question_id !== questionId || this.submitted.has(questionId)) return false;
    this.submitted.add(questionId);
    this.pending.set(questionId, row);
    return true;
  }

  /** Mentés (újrapróbálás is). A sor csak sikeres mentés után törlődik; hibánál megmarad. Párhuzamos duplikált hívás nem indít újabb kérést. */
  async save(sb: PersistClient, questionId: string): Promise<SaveOutcome> {
    const row = this.pending.get(questionId);
    if (!row || this.inflight.has(questionId)) return { kind: "skipped" };
    const gen = this.gen;
    this.inflight.add(questionId); this.status.set(questionId, "saving");
    let res;
    try { res = await saveAttempt(sb, row); }
    finally { if (gen === this.gen) this.inflight.delete(questionId); }
    if (gen !== this.gen) return { kind: "stale" };
    if (res.ok) { this.pending.delete(questionId); this.status.set(questionId, "saved"); return { kind: "saved" }; }
    this.status.set(questionId, "failed");
    return { kind: "failed", error: res.error, authExpired: res.authExpired };
  }

  /** Megszakítás/elhagyás előtti ellenőrzés: folyamatban lévő vagy sikertelen mentés mellett nem szabad törölni az állapotot. */
  abortGuard(): LeaveGuard {
    if (this.busyFlag || this.inflight.size > 0) return "saving";
    if (this.pending.size > 0) return "unsaved";
    return "ok";
  }

  /**
   * Munkamenet lezárása. Csak akkor engedett, ha minden válasz mentve van (az RLS a lezárt munkamenetbe amúgy sem enged új választ).
   * A sikert az adatbázis visszaigazolása adja (lásd finishSession); sikertelen lezárás után újrapróbálható.
   */
  async finish(sb: PersistClient): Promise<FinishOutcome> {
    if (!this.sid) return { kind: "skipped" };
    if (this.fin === "saved") return { kind: "already" };
    if (this.fin === "saving") return { kind: "skipped" };
    if (this.abortGuard() !== "ok") return { kind: "blocked" };
    const gen = this.gen, sid = this.sid;
    this.fin = "saving";
    let res;
    try { res = await finishSession(sb, sid); }
    catch { res = { ok: false as const, error: "A munkamenet lezárása nem sikerült. Próbáld újra később.", authExpired: false }; }
    if (gen !== this.gen) return { kind: "stale" };
    if (res.ok) { this.fin = "saved"; return { kind: "finished" }; }
    this.fin = "failed";
    return { kind: "failed", error: res.error, authExpired: res.authExpired };
  }

  /** Komponens eltávolításakor: a még mentetlen sorok utolsó (idempotens) mentési kísérlete. Az eredmény már nem érint UI-állapotot. */
  flushPending(sb: PersistClient): void {
    for (const id of [...this.pending.keys()]) void this.save(sb, id);
  }
}
