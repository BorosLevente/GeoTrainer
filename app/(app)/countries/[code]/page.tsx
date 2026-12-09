import Link from "next/link";
import { notFound } from "next/navigation";
import { ClueList, type ClueRow } from "@/components/ClueList";
import { Notice } from "@/components/Notice";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
export default async function Page({ params }: { params: { code: string } }) {
  const sb = createClient();
  const { data: c, error: ce } = await sb.from("countries").select("*").ilike("iso2", params.code).maybeSingle();
  if (ce) return <Notice kind="error">{friendlyError(ce, "Az ország betöltése")}</Notice>;
  if (!c) notFound();
  const [clues, favs] = await Promise.all([
    sb.from("clues").select("*, categories(name_hu), countries(name_hu), clue_images(id,url,alt_text,attribution)").eq("country_id", c.id).order("title"),
    sb.from("favorites").select("clue_id")
  ]);
  const favIds = new Set(((favs.data ?? []) as { clue_id: string }[]).map((f) => f.clue_id));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold">{c.name_hu}</h1><p className="text-sm text-mute">{c.name_en} · {c.continent}</p></div>
        <Link href={`/practice?country=${c.id}`} className="btn btn-primary">Gyakorlás indítása</Link></div>
      <h2 className="font-semibold">Kapcsolódó tananyagok</h2>
      {clues.error ? <Notice kind="error">{friendlyError(clues.error, "A tananyagok betöltése")}</Notice>
        : <ClueList clues={(clues.data ?? []) as unknown as ClueRow[]} favoriteIds={favs.error ? undefined : favIds} emptyText="Ehhez az országhoz még nincs tananyag." />}
      {(c.source_url || c.license) && <p className="break-words text-xs text-mute">Adatforrás: {c.source_url ?? "–"} · Licenc: {c.license ?? "–"}</p>}
    </div>);
}
