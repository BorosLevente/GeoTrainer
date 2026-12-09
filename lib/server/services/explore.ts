import "server-only";
import type { ClueCard } from "@/components/ClueList";
import { masteryBy } from "@/lib/engine/analytics";
import { approvedCountsByCountry, loadClues, loadCountries } from "./catalog";
import { requireViewer, type Ctx } from "./context";
import { favoriteIds } from "./favorites";
import { loadFacts } from "./learner";

/** Országlista a felhasználó saját tudásszintjével (csak a saját tárolt válaszaiból). */
export async function countryOverview(ctx: Ctx) {
  const v = requireViewer(ctx);
  const [countries, counts, facts] = await Promise.all([loadCountries(ctx.store), approvedCountsByCountry(ctx.store), loadFacts(ctx.store, v.id)]);
  const mastery = new Map(masteryBy(facts, (a) => a.country_id).map((m) => [m.key, m]));
  return countries.map((c) => ({
    id: c.id, iso2: c.iso2, name_hu: c.name_hu, name_en: c.name_en, continent: c.continent, questions: counts.get(c.id) ?? 0, coverage: c.coverage_status,
    level: mastery.get(c.id)?.level ?? null, score: mastery.get(c.id)?.score ?? null, answers: mastery.get(c.id)?.total ?? 0
  }));
}

export async function clueCards(ctx: Ctx, where?: { country_id?: string }): Promise<{ clues: ClueCard[]; favorites: Set<string> }> {
  const [clues, favorites] = await Promise.all([loadClues(ctx.store, where), favoriteIds(ctx)]);
  return {
    favorites,
    clues: clues.map((c) => ({
      id: c.id, title: c.title, description: c.description, tips: c.tips, difficulty: c.difficulty, source_url: c.source_url, license: c.license,
      category: c.category, country: c.country, images: c.images.map((i) => ({ id: i.id, url: i.url, alt_text: i.alt_text, attribution: i.attribution, license: i.license }))
    }))
  };
}

/** A kérdésszerkesztő törzsadatai. */
export async function editorData(ctx: Ctx) {
  const [countries, categories, regions] = await Promise.all([loadCountries(ctx.store), ctx.store.list("categories"), ctx.store.list("regions")]);
  return {
    countries: countries.map((c) => ({ id: c.id, name: c.name_hu, iso2: c.iso2 })),
    categories: [...categories].sort((a, b) => a.name_hu.localeCompare(b.name_hu, "hu")).map((c) => ({ id: c.id, name: c.name_hu })),
    regions: regions.map((r) => ({ id: r.id, name: r.name_hu, country_id: r.country_id })).sort((a, b) => a.name.localeCompare(b.name, "hu"))
  };
}
