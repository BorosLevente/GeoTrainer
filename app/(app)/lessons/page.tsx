import { ClueList } from "@/components/ClueList";
import { GuideLibrary } from "@/components/guides/GuideLibrary";
import { Disclosure, PageHeader } from "@/components/ui";
import { GUIDE_INDEX } from "@/lib/guides";
import { getCtx } from "@/lib/server/auth/session";
import { loadCountries } from "@/lib/server/services/catalog";
import { clueCards } from "@/lib/server/services/explore";

export const metadata = { title: "Tananyagok" };
export default async function Page() {
  const ctx = await getCtx();
  const [{ clues, favorites }, countries] = await Promise.all([clueCards(ctx), loadCountries(ctx.store)]);
  const byIso = new Map(countries.map((c) => [c.iso2, c]));
  const entries = GUIDE_INDEX.map((g) => ({ iso2: g.iso2, name: byIso.get(g.iso2)?.name_hu ?? g.title, id: byIso.get(g.iso2)?.id, continent: byIso.get(g.iso2)?.continent ?? g.continent, items: g.items }))
    .sort((a, b) => a.name.localeCompare(b.name, "hu"));
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Felfedezés" title="Tananyagok" description="Teljes országútmutatók a Plonk It alapján: rendszámok, bollardok, villanyoszlopok, táblák, felfestések és regionális jegyek. Válassz egy országot!" />
      <GuideLibrary entries={entries} />
      <Disclosure title={`Gyors jegyek és kedvencek (${clues.length})`}>
        <ClueList clues={clues} favoriteIds={favorites} emptyText="Még nincs tananyag." />
      </Disclosure>
    </div>
  );
}
