import type { Attempt } from "@/types";

export const accuracy = (xs: Attempt[]) => (xs.length ? xs.filter((a) => a.is_correct).length / xs.length : 0);
export const avgTimeMs = (xs: Attempt[]) => (xs.length ? xs.reduce((s, a) => s + a.time_ms, 0) / xs.length : 0);

/** Az országhoz sorolás kulcsa: csak az egyértelműen EGY országhoz tartozó kérdés számít országosnak. */
export function countryKey(a: Attempt): string | null {
  if (a.question_country_ids) return a.question_country_ids.length === 1 ? a.question_country_ids[0] : null;
  return a.expected_country_id;
}
export const isMultiCountry = (a: Attempt): boolean => (a.question_country_ids?.length ?? 0) > 1;

export interface GroupStat { key: string; total: number; correct: number; accuracy: number }

export function groupStats(xs: Attempt[], keyOf: (a: Attempt) => string | null): GroupStat[] {
  const m = new Map<string, { total: number; correct: number }>();
  for (const a of xs) {
    const k = keyOf(a); if (!k) continue;
    const g = m.get(k) ?? { total: 0, correct: 0 };
    g.total++; if (a.is_correct) g.correct++;
    m.set(k, g);
  }
  return [...m].map(([key, g]) => ({ key, ...g, accuracy: g.correct / g.total }));
}

/** Leggyengébb elemek: legalább minAttempts próbálkozással, pontosság szerint növekvően. */
export function weakest(stats: GroupStat[], limit = 5, minAttempts = 3): GroupStat[] {
  return stats.filter((g) => g.total >= minAttempts && g.accuracy < 1).sort((a, b) => a.accuracy - b.accuracy || b.total - a.total).slice(0, limit);
}

/** Országonkénti statisztika + külön „több országot érintő / összehasonlító” csoport. */
export function countryStats(xs: Attempt[]): { byCountry: GroupStat[]; multi: { total: number; correct: number; accuracy: number } } {
  const multiList = xs.filter(isMultiCountry);
  const correct = multiList.filter((a) => a.is_correct).length;
  return { byCountry: groupStats(xs, countryKey), multi: { total: multiList.length, correct, accuracy: multiList.length ? correct / multiList.length : 0 } };
}

export const sessionCount = (xs: Attempt[]): number => new Set(xs.map((a) => a.session_id).filter(Boolean)).size;

export interface Confusion { expected: string; chosen: string; count: number }
/** Hibás válaszok, ahol a választott ország ismert és eltér a vártól. */
export function confusedPairs(xs: Attempt[], limit = 5): Confusion[] {
  const m = new Map<string, Confusion>();
  for (const a of xs) {
    const exp = countryKey(a);
    if (a.is_correct || !exp || !a.chosen_country_id || exp === a.chosen_country_id) continue;
    const k = `${exp}>${a.chosen_country_id}`;
    const c = m.get(k) ?? { expected: exp, chosen: a.chosen_country_id, count: 0 };
    c.count++; m.set(k, c);
  }
  return [...m.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

export function progressByDay(xs: Attempt[]): { day: string; accuracy: number; total: number }[] {
  const m = new Map<string, Attempt[]>();
  for (const a of xs) { const d = a.created_at.slice(0, 10); m.set(d, [...(m.get(d) ?? []), a]); }
  return [...m].sort(([a], [b]) => a.localeCompare(b)).map(([day, list]) => ({ day, accuracy: Math.round(accuracy(list) * 100), total: list.length }));
}
