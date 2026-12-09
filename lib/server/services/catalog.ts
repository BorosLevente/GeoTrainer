import type {
  CategoryRow, ClueImageRow, ClueRow, CountryComparisonRow, CountryRow, QuestionCountryRow, QuestionOptionRow, QuestionRow, RegionRow
} from "@/types/domain";
import type { DataStore } from "../store/types";
import { COUNTRY_ALIASES } from "@/lib/geo/countries";
import type { NamedEntity } from "@/lib/engine/grading";

/** Kérdés a kapcsolataival (csak szerveroldalon – helyes választ tartalmaz). */
export interface FullQuestion extends QuestionRow { countryIds: string[]; options: QuestionOptionRow[] }

export async function loadCountries(store: DataStore): Promise<CountryRow[]> {
  return store.list("countries", { order: [{ col: "name_hu" }] });
}
export async function loadCategories(store: DataStore): Promise<CategoryRow[]> {
  return store.list("categories", { order: [{ col: "name_hu" }] });
}
export async function loadRegions(store: DataStore, countryId?: string): Promise<RegionRow[]> {
  return store.list("regions", { where: countryId ? { country_id: countryId } : undefined, order: [{ col: "name_hu" }] });
}
export async function loadComparisons(store: DataStore): Promise<CountryComparisonRow[]> {
  return store.list("country_comparisons", { order: [{ col: "title" }] });
}

export interface ClueWithMeta extends ClueRow { images: ClueImageRow[]; country: { iso2: string; name_hu: string } | null; category: { name_hu: string } | null }
export async function loadClues(store: DataStore, where?: { country_id?: string }): Promise<ClueWithMeta[]> {
  const [clues, images, countries, categories] = await Promise.all([
    store.list("clues", { where, order: [{ col: "title" }] }), store.list("clue_images"), loadCountries(store), loadCategories(store)
  ]);
  return clues.map((c) => {
    const co = countries.find((x) => x.id === c.country_id);
    const ca = categories.find((x) => x.id === c.category_id);
    return { ...c, images: images.filter((i) => i.clue_id === c.id), country: co ? { iso2: co.iso2, name_hu: co.name_hu } : null, category: ca ? { name_hu: ca.name_hu } : null };
  });
}

/** Kérdések a kapcsolataikkal. A státuszszűrő nélkül minden kérdést ad (admin); gyakorláshoz approved. */
export async function loadFullQuestions(store: DataStore, opts: { status?: QuestionRow["status"] | QuestionRow["status"][]; ids?: string[] } = {}): Promise<FullQuestion[]> {
  const where: Record<string, unknown> = {};
  if (opts.status) where.status = Array.isArray(opts.status) ? { in: opts.status } : opts.status;
  if (opts.ids) where.id = { in: opts.ids };
  const qs = await store.list("questions", { where: where as never });
  if (!qs.length) return [];
  const ids = qs.map((q) => q.id);
  const chunks = <T,>(arr: T[], n: number) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
  const qc: QuestionCountryRow[] = []; const opt: QuestionOptionRow[] = [];
  for (const part of chunks(ids, 200)) {
    const [a, b] = await Promise.all([store.list("question_countries", { where: { question_id: { in: part } } }), store.list("question_options", { where: { question_id: { in: part } } })]);
    qc.push(...a); opt.push(...b);
  }
  const byQ = new Map<string, string[]>(); for (const r of qc) byQ.set(r.question_id, [...(byQ.get(r.question_id) ?? []), r.country_id]);
  const optByQ = new Map<string, QuestionOptionRow[]>(); for (const o of opt) optByQ.set(o.question_id, [...(optByQ.get(o.question_id) ?? []), o]);
  return qs.map((q) => ({ ...q, countryIds: byQ.get(q.id) ?? [], options: (optByQ.get(q.id) ?? []).sort((a, b) => a.position - b.position) }));
}

export function countryEntities(countries: CountryRow[]): NamedEntity[] {
  return countries.map((c) => ({ id: c.id, display: c.name_hu, names: [c.name_hu, c.name_en, c.iso2, ...(COUNTRY_ALIASES[c.iso2] ?? [])] }));
}
export function regionEntities(regions: RegionRow[]): NamedEntity[] {
  return regions.map((r) => ({ id: r.id, display: r.name_hu, names: [r.name_hu, r.name_en, ...(r.code ? [r.code] : [])] }));
}

/** Országonként hány jóváhagyott kérdés van (az „aktív kérdéskészlet” jelzéséhez, Master Spec 7). */
export const ACTIVE_COUNTRY_MIN_QUESTIONS = 3;
export async function approvedCountsByCountry(store: DataStore): Promise<Map<string, number>> {
  const approved = new Set((await store.list("questions", { where: { status: "approved" } })).map((q) => q.id));
  const m = new Map<string, number>();
  for (const r of await store.list("question_countries")) if (approved.has(r.question_id)) m.set(r.country_id, (m.get(r.country_id) ?? 0) + 1);
  return m;
}
