import type { Country, PracticeSettings, Question } from "@/types";
import { normalizeText } from "./normalize";

export function filterCountries(countries: Country[], query: string, continent: string | null): Country[] {
  const q = normalizeText(query);
  return countries.filter((c) => {
    if (continent && c.continent !== continent) return false;
    if (!q) return true;
    return normalizeText(c.name_hu).includes(q) || normalizeText(c.name_en).includes(q) || c.iso2.toLowerCase() === q;
  });
}

/** single/compare: kizárólag a kiválasztott országokhoz tartozó kérdések; random: bármely. */
export function filterQuestions(all: Question[], s: PracticeSettings): Question[] {
  return all.filter((q) => {
    if (s.mode !== "random") {
      if (s.countryIds.length === 0 || q.countryIds.length === 0) return false;
      if (!q.countryIds.every((id) => s.countryIds.includes(id))) return false;
    }
    if (s.categoryIds.length && (!q.category_id || !s.categoryIds.includes(q.category_id))) return false;
    if (s.difficulty && q.difficulty !== s.difficulty) return false;
    if (s.types.length && !s.types.includes(q.type)) return false;
    return true;
  });
}

export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function buildQuiz(all: Question[], s: PracticeSettings, rng: () => number = Math.random): Question[] {
  return shuffle(filterQuestions(all, s), rng).slice(0, Math.max(1, s.count));
}
