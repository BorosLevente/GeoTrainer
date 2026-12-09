import { normalizeText } from "@/lib/practice/normalize";
import type { Presentation, QuestionType } from "@/types/domain";

/**
 * Szerveroldali válaszellenőrzés (a helyes válasz a kliensre csak a válaszadás UTÁN kerül).
 * Tiszta függvények: minden adatot paraméterként kapnak, így teljesen tesztelhetők.
 */
export type AnswerInput =
  | { kind: "option"; optionId: string }
  | { kind: "country"; countryId: string }
  | { kind: "region"; regionId: string }
  | { kind: "text"; text: string }
  | { kind: "bool"; value: boolean }
  | { kind: "timeout" };

export interface GradeQuestion {
  id: string; type: QuestionType; correct_text: string | null; accepted_answers: string[];
  countryIds: string[]; region_id: string | null;
  options: { id: string; label: string; is_correct: boolean; explanation: string | null }[];
}
export interface NamedEntity { id: string; names: string[]; display: string }
export interface GradeContext { countries: NamedEntity[]; regions: NamedEntity[] }
export interface GradeItem { presentation: Presentation; choice_ids?: string[] }

export interface GradeResult {
  correct: boolean; timedOut: boolean; valid: boolean;
  chosenCountryId: string | null; chosenRegionId: string | null; answerText: string;
  correctDisplay: string; optionExplanation: string | null;
}

/** Levenshtein-távolság (kis, korlátozott elírás-tűréshez). */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Szabad szöveges egyeztetés névlistával. Pontos (normalizált) egyezés, vagy legfeljebb 1 elírás 6+ karakteres névnél –
 * de CSAK ha a válasz nem egyezik pontosan egy másik entitás nevével, és az elírás egyértelműen egy entitásra mutat.
 */
export function resolveByName(text: string, entities: NamedEntity[]): NamedEntity | null {
  const t = normalizeText(text);
  if (!t) return null;
  const exact = entities.find((e) => e.names.some((n) => normalizeText(n) === t));
  if (exact) return exact;
  if (t.length < 6) return null;
  const near = entities.filter((e) => e.names.some((n) => { const nn = normalizeText(n); return nn.length >= 6 && editDistance(nn, t, 1) <= 1; }));
  return near.length === 1 ? near[0] : null;
}

export function textMatches(text: string, accepted: string[]): boolean {
  const t = normalizeText(text);
  if (!t) return false;
  return accepted.some((a) => { const n = normalizeText(a); return n === t || (n.length >= 6 && editDistance(n, t, 1) <= 1); });
}

const TRUE_WORDS = ["igaz", "true"];

export function gradeAnswer(q: GradeQuestion, item: GradeItem, answer: AnswerInput, ctx: GradeContext): GradeResult {
  const correctCountry = q.countryIds.length === 1 ? q.countryIds[0] : null;
  const countryById = (id: string | null) => ctx.countries.find((c) => c.id === id) ?? null;
  const regionById = (id: string | null) => ctx.regions.find((r) => r.id === id) ?? null;
  const correctOption = q.options.find((o) => o.is_correct) ?? null;
  const truth = (q.correct_text ?? "").toLowerCase();
  const correctDisplay =
    q.type === "country" ? countryById(correctCountry)?.display ?? "?" :
    q.type === "region" ? regionById(q.region_id)?.display ?? "?" :
    q.type === "true_false" ? (TRUE_WORDS.includes(truth) ? "Igaz" : "Hamis") :
    correctOption ? correctOption.label : q.correct_text ?? "?";
  const base: GradeResult = { correct: false, timedOut: false, valid: true, chosenCountryId: null, chosenRegionId: null, answerText: "", correctDisplay, optionExplanation: null };

  if (answer.kind === "timeout") return { ...base, timedOut: true, answerText: "(időtúllépés)" };

  if ((q.type === "multiple_choice" || q.type === "image") && q.options.length) {
    if (answer.kind !== "option") return { ...base, valid: false };
    const opt = q.options.find((o) => o.id === answer.optionId);
    if (!opt) return { ...base, valid: false };
    // ha az opció egy ország nevét viseli, az összekeverés-elemzéshez feljegyezzük
    const chosenCountry = ctx.countries.find((c) => c.names.some((n) => normalizeText(n) === normalizeText(opt.label)));
    return { ...base, correct: opt.is_correct, answerText: opt.label, chosenCountryId: chosenCountry?.id ?? null, optionExplanation: opt.is_correct ? null : opt.explanation };
  }

  if (q.type === "country") {
    if (answer.kind === "country") {
      if (item.presentation === "options" && item.choice_ids && !item.choice_ids.includes(answer.countryId)) return { ...base, valid: false };
      const c = countryById(answer.countryId);
      if (!c) return { ...base, valid: false };
      return { ...base, correct: c.id === correctCountry, chosenCountryId: c.id, answerText: c.display };
    }
    if (answer.kind === "text") {
      const c = resolveByName(answer.text, ctx.countries);
      const extra = !c && textMatches(answer.text, q.accepted_answers);
      return { ...base, correct: (c?.id ?? null) === correctCountry && !!c || extra, chosenCountryId: c?.id ?? null, answerText: answer.text.slice(0, 200) };
    }
    return { ...base, valid: false };
  }

  if (q.type === "region") {
    if (answer.kind === "region") {
      if (item.choice_ids && !item.choice_ids.includes(answer.regionId)) return { ...base, valid: false };
      const r = regionById(answer.regionId);
      if (!r) return { ...base, valid: false };
      return { ...base, correct: r.id === q.region_id, chosenRegionId: r.id, answerText: r.display };
    }
    if (answer.kind === "text") {
      const r = resolveByName(answer.text, ctx.regions);
      return { ...base, correct: !!r && r.id === q.region_id, chosenRegionId: r?.id ?? null, answerText: answer.text.slice(0, 200) };
    }
    return { ...base, valid: false };
  }

  if (q.type === "true_false") {
    if (answer.kind !== "bool") return { ...base, valid: false };
    return { ...base, correct: answer.value === TRUE_WORDS.includes(truth), answerText: answer.value ? "Igaz" : "Hamis" };
  }

  // text (és opció nélküli képes kérdés)
  if (answer.kind !== "text") return { ...base, valid: false };
  const accepted = [q.correct_text ?? "", ...q.accepted_answers].filter(Boolean);
  return { ...base, correct: textMatches(answer.text, accepted), answerText: answer.text.slice(0, 200) };
}
