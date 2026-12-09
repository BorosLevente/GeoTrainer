"use client";
import { useState } from "react";
import { ClueList, type ClueCard } from "./ClueList";

export function FavoritesList({ initial }: { initial: ClueCard[] }) {
  const [clues, setClues] = useState(initial);
  return <ClueList clues={clues} favoriteIds={new Set(clues.map((c) => c.id))} onFavoriteChange={(id, fav) => { if (!fav) setClues((p) => p.filter((c) => c.id !== id)); }}
    emptyText="Még nincs kedvenc tananyagod. A Tananyagok oldalon a csillaggal jelölhetsz meg egyet." />;
}
