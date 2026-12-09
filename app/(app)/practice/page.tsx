import { PageHeader } from "@/components/ui";
import { PracticeSetup } from "@/components/practice/PracticeSetup";
import { getCtx } from "@/lib/server/auth/session";
import { mapsAvailable } from "@/lib/server/maps/streetview";
import { approvedCountsByCountry, loadCategories, loadCountries, loadRegions } from "@/lib/server/services/catalog";

export const metadata = { title: "Gyakorlás" };

const list = (v: string | undefined) => (v ? v.split(",").filter(Boolean).slice(0, 60) : []);

export default async function Page(props: { searchParams: Promise<Record<string, string | undefined>> }) {
  const searchParams = await props.searchParams;
  const ctx = await getCtx();
  const [countries, categories, regions, counts] = await Promise.all([loadCountries(ctx.store), loadCategories(ctx.store), loadRegions(ctx.store), approvedCountsByCountry(ctx.store)]);
  const regionCountryIds = [...new Set(regions.map((r) => r.country_id))];
  const s = ctx.viewer!.settings;
  return (
    <>
      <PageHeader eyebrow="Gyakorlás" title="Válassz módot" description="Minden kör változatos: ugyanaz a kérdés nem ismétlődik egy körön belül, és a rendszer figyel a gyengeségeidre." />
      <PracticeSetup
        countries={countries.map((c) => ({ id: c.id, iso2: c.iso2, name: c.name_hu, continent: c.continent, questions: counts.get(c.id) ?? 0 }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name_hu }))}
        regionCountries={countries.filter((c) => regionCountryIds.includes(c.id)).map((c) => ({ id: c.id, name: c.name_hu }))}
        mapsAvailable={mapsAvailable()}
        defaults={{ confidence: s.confidenceEnabled ?? false, feedback: s.feedbackMode ?? "immediate" }}
        initial={{
          mode: searchParams.mode, countryIds: list(searchParams.countryIds), categoryIds: list(searchParams.categoryIds),
          count: searchParams.count ? Number(searchParams.count) : undefined, autostart: searchParams.autostart === "1"
        }}
      />
    </>
  );
}
