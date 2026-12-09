"use client";
import Link from "next/link";
import { useState } from "react";
import { ClueList, type ClueRow } from "./ClueList";

/** A kedvencek oldal listája: eltávolítás után a kártya azonnal eltűnik (a törlés előtte az adatbázisban megtörtént). */
export function FavoritesList({ initial }: { initial: ClueRow[] }) {
  const [rows, setRows] = useState(initial);
  const ids = new Set(initial.map((c) => c.id));
  if (rows.length === 0) return (
    <div className="card space-y-2 text-sm text-mute"><p>Még nincs kedvenc tananyagod.</p><Link href="/lessons" className="btn btn-primary w-fit">Tananyagok böngészése</Link></div>);
  return <ClueList clues={rows} favoriteIds={ids} onFavoriteChange={(id, fav) => { if (!fav) setRows((r) => r.filter((c) => c.id !== id)); }} />;
}
