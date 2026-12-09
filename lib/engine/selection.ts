import { isDue, type Progress } from "./srs";
import { mulberry32, weightedIndex, type Rng } from "./random";

/**
 * Változatos és adaptív kérdéskiválasztás (Master Spec 6, 6.1). Determinisztikus (seed), súlyozott, konfigurálható,
 * és minden kiválasztott kérdéshez indoklást ad (naplózható).
 *
 * Lépések:
 *  1. Esedékes ismétlések lefoglalása (legfeljebb maxDueShare arányban; ismétlő módban akár az egész kör).
 *     Az esedékes ismétlés felülírja a „nemrég látott” csökkentést (6.1: az ismétlés-kerülés nem írhatja felül).
 *  2. A többi hely súlyozott, visszatevés nélküli mintavétellel: új kérdés előnyben, nemrég látott/helyesen
 *     megválaszolt kérdés súlya csökken, gyenge ország és gyakori keverés felé tolódik, nehézség a szinthez igazodik.
 *     Körön belüli büntetés: ugyanaz az ország / helyszín / egymás utáni kategória.
 *  3. Sorrendezés: egymás után lehetőleg ne legyen azonos ország vagy kategória.
 *  4. Ha a készlet kicsi, nem gyárt hamis változatosságot: kevesebb kérdést ad, és jelzi a korlátot.
 */
export interface CandidateMeta {
  id: string; countryIds: string[]; regionId: string | null; categoryId: string | null; difficulty: number; locationKey: string | null;
}
export interface SelectionConfig {
  maxDueShare: number; unseenBonus: number; recentPenalty: number; recentWindow: number; weakBonus: number; weakMinAttempts: number;
  confusionBonus: number; sameCountryPenalty: number; sameLocationPenalty: number; consecutiveCategoryPenalty: number;
  lastRoundCountryPenalty: number; difficultyMismatchPenalty: number; correctDecayDays: number;
}
export const DEFAULT_SELECTION_CONFIG: SelectionConfig = {
  maxDueShare: 0.4, unseenBonus: 1.6, recentPenalty: 0.15, recentWindow: 40, weakBonus: 1.2, weakMinAttempts: 3, confusionBonus: 0.6,
  sameCountryPenalty: 0.04, sameLocationPenalty: 0.01, consecutiveCategoryPenalty: 0.45, lastRoundCountryPenalty: 0.5,
  difficultyMismatchPenalty: 0.55, correctDecayDays: 7
};

export interface SelectionInput {
  candidates: CandidateMeta[];
  count: number;
  progress: Map<string, Progress>;
  /** A felhasználó legutóbbi válaszainak kérdés-azonosítói (legfrissebb elöl). */
  recentQuestionIds: string[];
  /** Az előző kör országai (ezek súlya csökken). */
  lastRoundCountryIds: string[];
  countryAccuracy: Map<string, { total: number; correct: number }>;
  confusionCountryIds: Set<string>;
  targetDifficulty: number | null;
  now: Date;
  seed: number;
  /** review: hibás/esedékes kérdések ismétlő köre (Master Spec 4. mód: hibás kérdések ismétlése). */
  review?: boolean;
  countryName?: (id: string) => string;
  config?: Partial<SelectionConfig>;
}
export interface Pick { meta: CandidateMeta; score: number; reasons: string[]; due: boolean }
export interface SelectionResult {
  picks: Pick[];
  /** Ha a kért mennyiséget vagy a változatosságot a készlet nem teszi lehetővé (UI-ban jelezzük). */
  limited: null | { requested: number; available: number; uniqueCountries: number; message: string };
  dueTotal: number;
}

const DAY = 86_400_000;
const primary = (c: CandidateMeta) => c.countryIds[0] ?? null;

export function baseScore(c: CandidateMeta, input: SelectionInput, cfg: SelectionConfig): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let s = 1;
  const p = input.progress.get(c.id);
  if (!p || p.seen_count === 0) { s *= cfg.unseenBonus; reasons.push("új, még nem látott kérdés"); }
  const recentIdx = input.recentQuestionIds.indexOf(c.id);
  if (recentIdx >= 0 && recentIdx < cfg.recentWindow) { s *= cfg.recentPenalty; reasons.push("nemrég látott (csökkentett súly)"); }
  if (p?.last_result && p.last_seen_at) {
    const days = (input.now.getTime() - new Date(p.last_seen_at).getTime()) / DAY;
    if (days < cfg.correctDecayDays) { s *= 0.3 + 0.7 * Math.max(0, days) / cfg.correctDecayDays; reasons.push("nemrég helyesen megválaszolt"); }
  }
  const cid = primary(c);
  if (cid) {
    const acc = input.countryAccuracy.get(cid);
    if (acc && acc.total >= cfg.weakMinAttempts) {
      const a = acc.correct / acc.total;
      if (a < 0.7) { s *= 1 + cfg.weakBonus * (1 - a); reasons.push(`gyenge ország: ${input.countryName?.(cid) ?? "?"} (${Math.round(a * 100)}%)`); }
    }
  }
  if (c.countryIds.some((id) => input.confusionCountryIds.has(id))) { s *= 1 + cfg.confusionBonus; reasons.push("gyakran összekevert országhoz kapcsolódik"); }
  if (input.targetDifficulty && Math.abs(c.difficulty - input.targetDifficulty) >= 2) { s *= cfg.difficultyMismatchPenalty; reasons.push("a szintedtől távoli nehézség (csökkentett súly)"); }
  if (cid && input.lastRoundCountryIds.includes(cid)) { s *= cfg.lastRoundCountryPenalty; reasons.push("az előző körben is szerepelt ez az ország"); }
  return { score: s, reasons };
}

/** Egymás után lehetőleg ne legyen azonos ország és kategória (stabil, mohó átrendezés). */
export function arrangeForVariety(picks: Pick[]): Pick[] {
  const rest = [...picks];
  const out: Pick[] = [];
  while (rest.length) {
    const prev = out[out.length - 1];
    let idx = 0;
    if (prev) {
      const ok = (p: Pick, cat: boolean) => primary(p.meta) !== primary(prev.meta) && (!cat || p.meta.categoryId !== prev.meta.categoryId);
      idx = rest.findIndex((p) => ok(p, true));
      if (idx < 0) idx = rest.findIndex((p) => ok(p, false));
      if (idx < 0) idx = 0;
    }
    out.push(rest.splice(idx, 1)[0]);
  }
  return out;
}

export function selectQuestions(input: SelectionInput): SelectionResult {
  const cfg = { ...DEFAULT_SELECTION_CONFIG, ...input.config };
  const rng: Rng = mulberry32(input.seed);
  const count = Math.max(1, Math.floor(input.count));
  const pool = input.candidates;
  const uniqueCountries = new Set(pool.map(primary).filter(Boolean)).size;

  const due = pool
    .filter((c) => isDue(input.progress.get(c.id), input.now))
    .sort((a, b) => (input.progress.get(a.id)!.due_at! < input.progress.get(b.id)!.due_at! ? -1 : 1) || input.progress.get(a.id)!.box - input.progress.get(b.id)!.box);

  const reviewPool = input.review
    ? pool.filter((c) => { const p = input.progress.get(c.id); return !!p && (p.wrong_count > 0 || p.lucky_count > 0 || isDue(p, input.now)); })
    : pool;

  const maxDue = input.review ? count : Math.floor(count * cfg.maxDueShare);
  const picks: Pick[] = due.slice(0, maxDue).filter((c) => reviewPool.includes(c)).map((meta) => ({
    meta, score: Infinity, due: true, reasons: [input.review ? "ismétlés: korábban hibás vagy esedékes kérdés" : "esedékes ismétlés (spaced repetition)"]
  }));
  const chosen = new Set(picks.map((p) => p.meta.id));

  const rest = reviewPool.filter((c) => !chosen.has(c.id));
  const scored = rest.map((c) => ({ c, ...baseScore(c, input, cfg) }));
  if (input.review) for (const s of scored) s.reasons.unshift("ismétlés: korábban hibás vagy szerencsés találat");

  const usedCountries = () => new Set(picks.map((p) => primary(p.meta)).filter(Boolean) as string[]);
  const usedLocations = () => new Set(picks.map((p) => p.meta.locationKey).filter(Boolean) as string[]);

  while (picks.length < count && scored.length) {
    const uc = usedCountries(), ul = usedLocations();
    const unusedCountriesLeft = scored.some((s) => { const k = primary(s.c); return !k || !uc.has(k); });
    const last = picks[picks.length - 1];
    const weights = scored.map((s) => {
      let w = s.score;
      const k = primary(s.c);
      if (k && uc.has(k) && unusedCountriesLeft) w *= cfg.sameCountryPenalty;
      if (s.c.locationKey && ul.has(s.c.locationKey)) w *= cfg.sameLocationPenalty;
      if (last && s.c.categoryId && last.meta.categoryId === s.c.categoryId) w *= cfg.consecutiveCategoryPenalty;
      return w;
    });
    const i = weightedIndex(weights, rng);
    if (i < 0) break;
    const s = scored.splice(i, 1)[0];
    picks.push({ meta: s.c, score: Math.round(weights[i] * 1000) / 1000, reasons: s.reasons.length ? s.reasons : ["kiegyensúlyozott merítés"], due: false });
  }

  const finalPicks = arrangeForVariety(picks);
  const roundCountries = new Set(finalPicks.map((p) => primary(p.meta)).filter(Boolean)).size;
  let limited: SelectionResult["limited"] = null;
  if (finalPicks.length < count) {
    limited = { requested: count, available: finalPicks.length, uniqueCountries, message: `A beállításoknak csak ${finalPicks.length} jóváhagyott kérdés felel meg (kérted: ${count}). Bővítsd a szűrőt, vagy várj a kérdésbank bővülésére.` };
  } else if (uniqueCountries > 0 && roundCountries < Math.min(count, 3) && uniqueCountries < count) {
    limited = { requested: count, available: finalPicks.length, uniqueCountries, message: `A kiválasztott készletben csak ${uniqueCountries} ország szerepel, ezért az országok ismétlődhetnek.` };
  }
  return { picks: finalPicks, limited, dueTotal: due.length };
}
