import type { AttemptFact } from "@/lib/engine/analytics";
import type { Progress } from "@/lib/engine/srs";
import type { AttemptRow } from "@/types/domain";
import type { DataStore } from "../store/types";

export const MAX_ANALYTICS_ATTEMPTS = 5000;

export interface QuestionMetaLite { countryIds: string[]; region_id: string | null; category_id: string | null; difficulty: number }

export async function questionMetaMap(store: DataStore): Promise<Map<string, QuestionMetaLite>> {
  const [qs, qc] = await Promise.all([store.list("questions"), store.list("question_countries")]);
  const countries = new Map<string, string[]>();
  for (const r of qc) { const l = countries.get(r.question_id); if (l) l.push(r.country_id); else countries.set(r.question_id, [r.country_id]); }
  return new Map(qs.map((q) => [q.id, { countryIds: countries.get(q.id) ?? [], region_id: q.region_id, category_id: q.category_id, difficulty: q.difficulty }]));
}

/**
 * Az elemzés alapja: a felhasználó TÁROLT válaszai a kérdések aktuális meta-adataival.
 * Az ország a kérdés JELENLEGI ország-kapcsolatából jön (többországos kérdés: külön csoport) – a Phase 1 döntés megőrzése.
 */
export function toFacts(attempts: AttemptRow[], meta: Map<string, QuestionMetaLite>): AttemptFact[] {
  return attempts.map((a) => {
    const m = meta.get(a.question_id);
    const cids = m?.countryIds ?? (a.expected_country_id ? [a.expected_country_id] : []);
    return {
      question_id: a.question_id, session_id: a.session_id, is_correct: a.is_correct, time_ms: a.time_ms, created_at: a.created_at,
      confidence: a.confidence, country_id: cids.length === 1 ? cids[0] : null, multi_country: cids.length > 1, region_id: m?.region_id ?? null,
      category_id: m?.category_id ?? null, difficulty: m?.difficulty ?? 1, chosen_country_id: a.chosen_country_id, mode: a.mode, timed_out: a.timed_out
    };
  });
}

export async function loadAttempts(store: DataStore, userId: string, limit = MAX_ANALYTICS_ATTEMPTS): Promise<AttemptRow[]> {
  return store.list("attempts", { where: { user_id: userId }, order: [{ col: "created_at", asc: false }], limit });
}

export async function loadFacts(store: DataStore, userId: string, meta?: Map<string, QuestionMetaLite>): Promise<AttemptFact[]> {
  const [attempts, m] = await Promise.all([loadAttempts(store, userId), meta ? Promise.resolve(meta) : questionMetaMap(store)]);
  return toFacts(attempts, m);
}

export async function loadProgress(store: DataStore, userId: string): Promise<Map<string, Progress>> {
  const rows = await store.list("user_question_progress", { where: { user_id: userId } });
  return new Map(rows.map((r) => [r.question_id, r]));
}
