import { MapExplorer } from "@/components/geo/MapExplorer";
import { PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth/session";
import { countryOverview } from "@/lib/server/services/explore";

export const metadata = { title: "Térkép" };
export default async function Page() {
  const rows = await countryOverview(await getCtx());
  return (<><PageHeader eyebrow="Felfedezés" title="Világtérkép" description="Kattints egy országra: megnyílik a teljes útmutatója (rendszám, bollard, villanyoszlop, táblák, regionális jegyek). A szín a tudásszintedet mutatja." />
    <MapExplorer countries={rows.map((r) => ({ id: r.id, iso2: r.iso2, name: r.name_hu, level: r.level, questions: r.questions, score: r.score, answers: r.answers }))} /></>);
}
