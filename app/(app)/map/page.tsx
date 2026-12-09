import { MapExplorer } from "@/components/geo/MapExplorer";
import { PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth/session";
import { countryOverview } from "@/lib/server/services/explore";

export const metadata = { title: "Térkép" };
export default async function Page() {
  const rows = await countryOverview(await getCtx());
  return (<><PageHeader eyebrow="Felfedezés" title="Tudástérkép" description="Az országok színe a saját tudásszintedet mutatja. Kattints egy országra a részletekért." />
    <MapExplorer countries={rows.map((r) => ({ iso2: r.iso2, name: r.name_hu, level: r.level, questions: r.questions, score: r.score, answers: r.answers }))} /></>);
}
