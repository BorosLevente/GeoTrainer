import { FavoritesList } from "@/components/FavoritesList";
import { PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth/session";
import { clueCards } from "@/lib/server/services/explore";

export const metadata = { title: "Kedvencek" };
export default async function Page() {
  const { clues, favorites } = await clueCards(await getCtx());
  return (<><PageHeader eyebrow="Felfedezés" title="Kedvencek" /><FavoritesList initial={clues.filter((c) => favorites.has(c.id))} /></>);
}
