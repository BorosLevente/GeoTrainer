import type { Ctx } from "./context";
import { loadCountries } from "./catalog";
import { GUIDE_INDEX } from "@/lib/guides";

/** Útmutatóval rendelkező országok magyar névvel, ábécérendben. */
export async function guideCountryOptions(ctx: Ctx) {
  const byIso = new Map((await loadCountries(ctx.store)).map((c) => [c.iso2, c.name_hu]));
  return GUIDE_INDEX.map((g) => ({ iso2: g.iso2, name: byIso.get(g.iso2) ?? g.title })).sort((a, b) => a.name.localeCompare(b.name, "hu"));
}
