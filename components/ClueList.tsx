/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { FavoriteButton } from "./FavoriteButton";

export interface ClueCard {
  id: string; title: string; description: string; tips: string | null; difficulty: number; source_url: string | null; license: string | null;
  category: { name_hu: string } | null; country: { name_hu: string; iso2: string } | null;
  images: { id: string; url: string; alt_text: string; attribution: string | null; license: string | null }[];
}
// Szerver- és kliensoldalon is használt: szerverről hívva nem adhat át függvényt (onChange) a kliens-komponensnek.
const diff = ["", "Könnyű", "Közepes", "Nehéz"];

export function ClueList({ clues, favoriteIds, onFavoriteChange, emptyText }: { clues: ClueCard[]; favoriteIds?: ReadonlySet<string>; onFavoriteChange?: (clueId: string, isFavorite: boolean) => void; emptyText?: string }) {
  if (!clues.length) return <div className="card text-sm text-mute">{emptyText ?? "Még nincs tananyag."}</div>;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{clues.map((c) => (
      <article key={c.id} className="card space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-2 text-xs text-mute">
            {c.country && <Link href={`/countries/${c.country.iso2.toLowerCase()}`} className="chip">{c.country.name_hu}</Link>}
            {c.category && <span className="chip">{c.category.name_hu}</span>}<span className="chip">{diff[c.difficulty]}</span>
          </div>
          {favoriteIds && <FavoriteButton clueId={c.id} initial={favoriteIds.has(c.id)} onChange={onFavoriteChange ? (v) => onFavoriteChange(c.id, v) : undefined} />}
        </div>
        <h3 className="font-semibold">{c.title}</h3><p className="text-sm text-mute">{c.description}</p>
        {c.tips && <p className="rounded-xl bg-bg p-3 text-sm">Felismerési tipp: {c.tips}</p>}
        {c.images.map((i) => <figure key={i.id}><img src={i.url} alt={i.alt_text} className="h-auto w-full rounded-xl" loading="lazy" />{(i.attribution || i.license) && <figcaption className="mt-1 text-xs text-mute">{[i.attribution, i.license].filter(Boolean).join(" · ")}</figcaption>}</figure>)}
        {(c.source_url || c.license) && <p className="text-xs text-mute [overflow-wrap:anywhere]">Forrás: {c.source_url ? <a className="text-brand" href={c.source_url} target="_blank" rel="noreferrer noopener">{c.source_url}</a> : "–"}{c.license ? ` · Licenc: ${c.license}` : ""}</p>}
      </article>
    ))}</div>
  );
}
