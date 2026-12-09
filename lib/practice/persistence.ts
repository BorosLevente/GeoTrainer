import { classifyError, friendlyError } from "@/lib/errors";
import type { Question } from "@/types";
import { expectedCountryId, type Answered } from "./session";

export const MAX_TIME_MS = 3_600_000; // egyezik az attempts_time_ms_max megszorítással (0004)

export interface AttemptRow {
  session_id: string; user_id: string; question_id: string;
  expected_country_id: string | null; chosen_country_id: string | null;
  answer_text: string; is_correct: boolean; time_ms: number;
}

/** Minimális Supabase-felület; a tesztekben mockolható. */
export interface PersistClient { from(table: string): any }

export type SaveStatus = "saving" | "saved" | "failed";
export type SaveResult = { ok: true } | { ok: false; error: string; authExpired: boolean };

export function clampTime(ms: number): number {
  if (!Number.isFinite(ms)) return 0;
  return Math.min(MAX_TIME_MS, Math.max(0, Math.round(ms)));
}

/** Egy válasz adatbázissorának összeállítása. A többországos kérdésnél az érintett ország NEM az első, hanem null. */
export function buildAttemptRow(sessionId: string, userId: string, q: Question, a: Answered, label: string): AttemptRow {
  return {
    session_id: sessionId, user_id: userId, question_id: q.id,
    expected_country_id: expectedCountryId(q), chosen_country_id: a.chosenCountryId,
    answer_text: label, is_correct: a.correct, time_ms: clampTime(a.timeMs)
  };
}

/**
 * Válasz mentése. Idempotens (unique(session_id, question_id) + ignoreDuplicates), így az újrapróbálás
 * nem hoz létre duplikátumot. Kivételt (hálózati hiba) is hibaeredménnyé alakít – a hívó nem veszíti el a választ.
 */
export async function saveAttempt(sb: PersistClient, row: AttemptRow): Promise<SaveResult> {
  try {
    const { error } = await sb.from("attempts").upsert(row, { onConflict: "session_id,question_id", ignoreDuplicates: true });
    if (error) return { ok: false, error: friendlyError(error, "A válasz mentése"), authExpired: classifyError(error) === "auth" };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: friendlyError(e, "A válasz mentése"), authExpired: classifyError(e) === "auth" };
  }
}

/**
 * Munkamenet lezárása (finished_at). Csak a még nyitott munkamenetet frissíti, így az újrapróbálás ártalmatlan.
 * A siker NEM az "nincs hiba" jelenti: az RLS vagy egy hiányzó sor miatt az UPDATE hiba nélkül 0 sort is érinthet.
 * Ezért a frissített sort visszaolvassuk; ha nincs, ellenőrizzük, hogy a munkamenet tényleg le van-e már zárva.
 */
export async function finishSession(sb: PersistClient, sessionId: string, now: Date = new Date()): Promise<SaveResult> {
  const fail = (e: unknown): SaveResult => ({ ok: false, error: friendlyError(e, "A munkamenet lezárása"), authExpired: classifyError(e) === "auth" });
  try {
    const upd = await sb.from("practice_sessions").update({ finished_at: now.toISOString() }).eq("id", sessionId).is("finished_at", null).select("id");
    if (upd.error) return fail(upd.error);
    if (Array.isArray(upd.data) && upd.data.length > 0) return { ok: true };
    // 0 érintett sor: vagy már le volt zárva (ez rendben van), vagy nem módosítható/nem létezik (ez hiba).
    const chk = await sb.from("practice_sessions").select("finished_at").eq("id", sessionId).maybeSingle();
    if (chk.error) return fail(chk.error);
    if (chk.data?.finished_at) return { ok: true };
    return { ok: false, error: "A munkamenet lezárása nem sikerült. Próbáld újra később.", authExpired: false };
  } catch (e) {
    return fail(e);
  }
}

/** Továbblépni csak mentett válasz után szabad (a helyi állapot és az adatbázis nem térhet el). */
export const canAdvance = (status: SaveStatus | undefined): boolean => status === "saved";
