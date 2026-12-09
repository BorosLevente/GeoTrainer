/**
 * Analitika kizárólag a TÁROLT válaszokból (Master Spec 10, Phase 5 kilépési feltétel: nem mockolt számok).
 */
export interface AttemptFact {
  question_id: string; session_id: string; is_correct: boolean; time_ms: number; created_at: string; confidence: number | null;
  /** Az egyértelműen egy országhoz tartozó kérdés országa (többországos kérdésnél null). */
  country_id: string | null; multi_country: boolean; region_id: string | null; category_id: string | null; difficulty: number;
  chosen_country_id: string | null; mode: string | null; timed_out: boolean;
}
export interface Bucket { key: string; total: number; correct: number; accuracy: number; avgTimeMs: number }

const DAY = 86_400_000;

export function bucketize(xs: AttemptFact[], keyOf: (a: AttemptFact) => string | null): Bucket[] {
  const m = new Map<string, { total: number; correct: number; time: number }>();
  for (const a of xs) {
    const k = keyOf(a); if (!k) continue;
    const g = m.get(k) ?? { total: 0, correct: 0, time: 0 };
    g.total++; if (a.is_correct) g.correct++; g.time += a.time_ms;
    m.set(k, g);
  }
  return [...m].map(([key, g]) => ({ key, total: g.total, correct: g.correct, accuracy: g.correct / g.total, avgTimeMs: g.time / g.total }));
}

export interface Overview { total: number; correct: number; accuracy: number; avgTimeMs: number; sessions: number; timeouts: number }
export function overview(xs: AttemptFact[]): Overview {
  const total = xs.length, correct = xs.filter((a) => a.is_correct).length;
  return {
    total, correct, accuracy: total ? correct / total : 0, avgTimeMs: total ? xs.reduce((s, a) => s + a.time_ms, 0) / total : 0,
    sessions: new Set(xs.map((a) => a.session_id)).size, timeouts: xs.filter((a) => a.timed_out).length
  };
}

export interface ConfusionPair { expected: string; chosen: string; count: number }
export function confusions(xs: AttemptFact[], limit = 10): ConfusionPair[] {
  const m = new Map<string, ConfusionPair>();
  for (const a of xs) {
    if (a.is_correct || !a.country_id || !a.chosen_country_id || a.country_id === a.chosen_country_id) continue;
    const k = `${a.country_id}>${a.chosen_country_id}`;
    const c = m.get(k) ?? { expected: a.country_id, chosen: a.chosen_country_id, count: 0 };
    c.count++; m.set(k, c);
  }
  return [...m.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}
/** Irányítatlan párok (A↔B), a gyakorlási ajánláshoz. */
export function confusionPairsUndirected(xs: AttemptFact[], limit = 5): { a: string; b: string; count: number }[] {
  const m = new Map<string, { a: string; b: string; count: number }>();
  for (const c of confusions(xs, 1000)) {
    const [a, b] = [c.expected, c.chosen].sort();
    const k = `${a}|${b}`;
    const v = m.get(k) ?? { a, b, count: 0 }; v.count += c.count; m.set(k, v);
  }
  return [...m.values()].sort((x, y) => y.count - x.count).slice(0, limit);
}

export interface CalibrationRow { confidence: number; label: string; total: number; accuracy: number }
const CONF_LABEL: Record<number, string> = { 1: "Csak tippeltem", 2: "Valószínű", 3: "Biztos vagyok" };
/** Confidence és helyesség kapcsolata; „szerencsés találat” = helyes, de tippelt. */
export function calibration(xs: AttemptFact[]): { rows: CalibrationRow[]; luckyGuesses: number; overconfidentErrors: number } {
  const rows = [1, 2, 3].map((c) => {
    const l = xs.filter((a) => a.confidence === c);
    return { confidence: c, label: CONF_LABEL[c], total: l.length, accuracy: l.length ? l.filter((a) => a.is_correct).length / l.length : 0 };
  });
  return {
    rows,
    luckyGuesses: xs.filter((a) => a.confidence === 1 && a.is_correct).length,
    overconfidentErrors: xs.filter((a) => a.confidence === 3 && !a.is_correct).length
  };
}

/** ISO-hét kezdőnapja (hétfő), UTC dátumként. */
export function weekStart(iso: string): string {
  const d = new Date(iso);
  const day = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10);
}
export const monthKey = (iso: string) => iso.slice(0, 7);

export interface TrendPoint { key: string; total: number; accuracy: number; avgTimeMs: number }
export function trend(xs: AttemptFact[], by: "day" | "week" | "month"): TrendPoint[] {
  const key = by === "day" ? (a: AttemptFact) => a.created_at.slice(0, 10) : by === "week" ? (a: AttemptFact) => weekStart(a.created_at) : (a: AttemptFact) => monthKey(a.created_at);
  return bucketize(xs, key).sort((a, b) => a.key.localeCompare(b.key)).map((b) => ({ key: b.key, total: b.total, accuracy: Math.round(b.accuracy * 100), avgTimeMs: Math.round(b.avgTimeMs) }));
}

export interface PeriodComparison { days: number; current: Overview; previous: Overview; accuracyDelta: number | null; countDelta: number; timeDeltaMs: number | null }
/** Fejlődés az előző, azonos hosszú időszakhoz képest. */
export function comparePeriods(xs: AttemptFact[], now: Date, days: number): PeriodComparison {
  const t = now.getTime();
  const cur = xs.filter((a) => { const x = new Date(a.created_at).getTime(); return x > t - days * DAY && x <= t; });
  const prev = xs.filter((a) => { const x = new Date(a.created_at).getTime(); return x > t - 2 * days * DAY && x <= t - days * DAY; });
  const c = overview(cur), p = overview(prev);
  return {
    days, current: c, previous: p,
    accuracyDelta: c.total && p.total ? c.accuracy - p.accuracy : null,
    countDelta: c.total - p.total,
    timeDeltaMs: c.total && p.total ? c.avgTimeMs - p.avgTimeMs : null
  };
}

export type MasteryLevel = "nincs adat" | "kezdő" | "fejlődő" | "magabiztos" | "mester";
/**
 * Országonkénti tudásszint: a legutóbbi (legfeljebb 20) válasz pontossága, a frissebbek nagyobb súllyal.
 * A szerencsés (tippelt) helyes válasz fél értékkel számít – így elkülönül a biztos tudás a szerencsétől.
 */
export function masteryScore(xs: AttemptFact[]): number | null {
  const sorted = [...xs].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 20);
  if (sorted.length < 3) return null;
  let w = 0, s = 0;
  sorted.forEach((a, i) => {
    const weight = Math.pow(0.9, i);
    const v = a.is_correct ? (a.confidence === 1 ? 0.5 : 1) : 0;
    w += weight; s += weight * v;
  });
  return s / w;
}
export function masteryLevel(score: number | null): MasteryLevel {
  if (score === null) return "nincs adat";
  if (score >= 0.9) return "mester";
  if (score >= 0.75) return "magabiztos";
  if (score >= 0.5) return "fejlődő";
  return "kezdő";
}
export function masteryBy(xs: AttemptFact[], keyOf: (a: AttemptFact) => string | null): { key: string; score: number | null; level: MasteryLevel; total: number }[] {
  const m = new Map<string, AttemptFact[]>();
  for (const a of xs) { const k = keyOf(a); if (!k) continue; const l = m.get(k); if (l) l.push(a); else m.set(k, [a]); }
  return [...m].map(([key, list]) => { const score = masteryScore(list); return { key, score, level: masteryLevel(score), total: list.length }; });
}

/** A felhasználó célnehézsége a legutóbbi 30 válasz alapján (1–3), kevés adatnál null. */
export function targetDifficulty(xs: AttemptFact[]): number | null {
  const recent = [...xs].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 30);
  if (recent.length < 10) return null;
  const acc = recent.filter((a) => a.is_correct).length / recent.length;
  return acc >= 0.85 ? 3 : acc >= 0.6 ? 2 : 1;
}

export interface FullAnalytics {
  overview: Overview; byCountry: Bucket[]; byRegion: Bucket[]; byCategory: Bucket[]; byDifficulty: Bucket[]; byMode: Bucket[];
  multiCountry: Overview; confusions: ConfusionPair[]; calibration: ReturnType<typeof calibration>;
  daily: TrendPoint[]; weekly: TrendPoint[]; monthly: TrendPoint[]; week: PeriodComparison; month: PeriodComparison;
  countryMastery: ReturnType<typeof masteryBy>; regionMastery: ReturnType<typeof masteryBy>;
}
export function fullAnalytics(xs: AttemptFact[], now: Date): FullAnalytics {
  return {
    overview: overview(xs),
    byCountry: bucketize(xs, (a) => a.country_id), byRegion: bucketize(xs, (a) => a.region_id),
    byCategory: bucketize(xs, (a) => a.category_id), byDifficulty: bucketize(xs, (a) => String(a.difficulty)),
    byMode: bucketize(xs, (a) => a.mode), multiCountry: overview(xs.filter((a) => a.multi_country)),
    confusions: confusions(xs), calibration: calibration(xs),
    daily: trend(xs, "day"), weekly: trend(xs, "week"), monthly: trend(xs, "month"),
    week: comparePeriods(xs, now, 7), month: comparePeriods(xs, now, 30),
    countryMastery: masteryBy(xs, (a) => a.country_id), regionMastery: masteryBy(xs, (a) => a.region_id)
  };
}
