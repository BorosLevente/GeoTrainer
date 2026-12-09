import { ClueList } from "@/components/ClueList";
import { PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth/session";
import { clueCards } from "@/lib/server/services/explore";

export const metadata = { title: "Tananyagok" };
export default async function Page() {
  const { clues, favorites } = await clueCards(await getCtx());
  return (<><PageHeader eyebrow="Felfedezés" title="Tananyagok" description="Rövid, forrással ellátott felismerési jegyek. A csillaggal kedvencekhez adhatod őket." />
    <ClueList clues={clues} favoriteIds={favorites} emptyText="Még nincs tananyag. Az admin felületen vehető fel." /></>);
}
