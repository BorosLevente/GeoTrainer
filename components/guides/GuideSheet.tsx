"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Dumbbell, X } from "lucide-react";
import type { Guide } from "@/lib/guides";
import { GuideView } from "./GuideView";

/** Oldalról becsúszó lap elhomályosított háttérrel; a háttérre kattintva vagy Esc-re bezárul. */
export function GuideSheet({ iso2, name, countryId, onClose }: { iso2: string; name: string; countryId?: string; onClose: () => void }) {
  const [guide, setGuide] = useState<Guide | null | "none">(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/guides/${iso2}`).then((r) => (r.ok ? r.json() : "none")).then((g) => { if (alive) setGuide(g); }).catch(() => alive && setGuide("none"));
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => { alive = false; window.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [iso2, onClose]);
  // portálon a body-ba: az oldal-animáció transzformja miatt a „fixed” különben a tartalomhoz igazodna
  return createPortal(
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={`${name} – útmutató`}>
      <button type="button" aria-label="Bezárás" onClick={onClose} className="absolute inset-0 h-full w-full animate-fade-in cursor-default bg-ink/30 backdrop-blur-md" />
      <div ref={panel} tabIndex={-1} className="absolute inset-y-0 right-0 flex w-full max-w-3xl animate-slide-in-right flex-col bg-bg shadow-2xl outline-none sm:rounded-l-3xl">
        <header className="flex items-center gap-3 border-b-2 border-line bg-panel px-5 py-4 sm:rounded-tl-3xl">
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Országútmutató</p>
            <h2 className="truncate text-2xl">{name}</h2>
          </div>
          {countryId && <Link href={`/practice?mode=clue&countryIds=${countryId}&autostart=1`} className="btn btn-primary"><Dumbbell size={16} aria-hidden /> Gyakorlás</Link>}
          <Link href={`/countries/${iso2.toLowerCase()}`} className="btn hidden sm:inline-flex">Teljes oldal</Link>
          <button type="button" onClick={onClose} className="btn btn-ghost px-2" aria-label="Bezárás"><X size={20} aria-hidden /></button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {guide === null ? <div className="space-y-3" role="status" aria-label="Betöltés"><div className="skeleton h-8 w-1/2" /><div className="skeleton h-40" /><div className="skeleton h-40" /></div>
            : guide === "none" ? <p className="text-mute">Ehhez az országhoz még nincs útmutató.</p>
            : <GuideView guide={guide} compact />}
        </div>
      </div>
    </div>,
    document.body
  );
}
