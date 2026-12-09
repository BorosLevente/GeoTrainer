import { ClueList, type ClueRow } from "@/components/ClueList";
import { Notice } from "@/components/Notice";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
export default async function Page() {
  const sb = createClient();
  const [clues, favs] = await Promise.all([
    sb.from("clues").select("*, categories(name_hu), countries(name_hu), clue_images(id,url,alt_text,attribution)").order("title"),
    sb.from("favorites").select("clue_id")
  ]);
  const favIds = new Set(((favs.data ?? []) as { clue_id: string }[]).map((f) => f.clue_id));
  return (<><h1 className="mb-6 text-2xl font-semibold">Tananyagok</h1>
    {clues.error ? <Notice kind="error">{friendlyError(clues.error, "A tananyagok betöltése")}</Notice> : <>
      {favs.error && <div className="mb-4"><Notice kind="error">A kedvencek állapotát nem sikerült betölteni, ezért a csillagok nem pontosak.</Notice></div>}
      <ClueList clues={(clues.data ?? []) as unknown as ClueRow[]} favoriteIds={favs.error ? undefined : favIds} /></>}</>);
}
