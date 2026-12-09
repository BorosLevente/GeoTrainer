"use client";
import { useMemo, useState } from "react";
import { Loader2, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { setFavorite } from "@/lib/favorites";
import { friendlyError } from "@/lib/errors";

/** Kedvenc-gomb: az állapot csak akkor vált, ha az adatbázis a műveletet elfogadta. */
export function FavoriteButton({ clueId, initial, onChange }: { clueId: string; initial: boolean; onChange?: (isFavorite: boolean) => void }) {
  const sb = useMemo(() => createClient(), []);
  const [fav, setFav] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function click() {
    if (busy) return;
    setBusy(true); setErr(null);
    try {
      const { data: { user } } = await sb.auth.getUser();
      if (!user) { setErr("A munkameneted lejárt. Jelentkezz be újra."); return; }
      const res = await setFavorite(sb as any, user.id, clueId, !fav);
      if (!res.ok) { setErr(res.error); return; }
      setFav(res.isFavorite); onChange?.(res.isFavorite);
    } catch (e) { setErr(friendlyError(e, "A művelet")); }
    finally { setBusy(false); }
  }
  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={click} disabled={busy} aria-pressed={fav} aria-label={fav ? "Eltávolítás a kedvencekből" : "Hozzáadás a kedvencekhez"}
        className={`btn px-2 ${fav ? "border-brand text-brand" : ""}`}>
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Star size={16} fill={fav ? "currentColor" : "none"} />}
      </button>
      {err && <p role="alert" className="max-w-[14rem] text-right text-xs text-bad">{err}</p>}
    </div>
  );
}
