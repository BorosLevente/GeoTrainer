"use client";
import { useState } from "react";
import { Loader2, Star } from "lucide-react";
import { api, errorText } from "@/lib/client/api";

/** Kedvenc-gomb: az állapot csak akkor vált, ha a szerver a műveletet elfogadta. */
export function FavoriteButton({ clueId, initial, onChange }: { clueId: string; initial: boolean; onChange?: (isFavorite: boolean) => void }) {
  const [fav, setFav] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function click() {
    if (busy) return;
    setBusy(true); setErr(null);
    try {
      const r = await api<{ isFavorite: boolean }>("/api/favorites", { body: { clueId, favorite: !fav } });
      setFav(r.isFavorite); onChange?.(r.isFavorite);
    } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  }
  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={click} disabled={busy} aria-pressed={fav} aria-label={fav ? "Eltávolítás a kedvencekből" : "Hozzáadás a kedvencekhez"} className={`btn px-2 ${fav ? "border-brand text-brand" : ""}`}>
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Star size={16} fill={fav ? "currentColor" : "none"} />}
      </button>
      {err && <p role="alert" className="max-w-[14rem] text-right text-xs text-bad">{err}</p>}
    </div>
  );
}
