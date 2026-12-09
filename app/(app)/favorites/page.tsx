import { FavoritesList } from "@/components/FavoritesList";
import type { ClueRow } from "@/components/ClueList";
import { Notice } from "@/components/Notice";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export default async function Page() {
  // RLS: csak a bejelentkezett felhasználó saját kedvencei kérdezhetők le.
  const { data, error } = await createClient().from("favorites")
    .select("created_at, clues(*, categories(name_hu), countries(name_hu), clue_images(id,url,alt_text,attribution))")
    .order("created_at", { ascending: false });
  const clues = ((data ?? []) as any[]).map((f) => f.clues).filter(Boolean) as ClueRow[];
  return (<><h1 className="mb-6 text-2xl font-semibold">Kedvencek</h1>
    {error ? <Notice kind="error">{friendlyError(error, "A kedvencek betöltése")}</Notice> : <FavoritesList initial={clues} />}</>);
}
