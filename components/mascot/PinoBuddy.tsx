"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { Pino, Bubble } from "./Pino";

const TIPS: Record<string, string> = {
  "/dashboard": "Szia, Pinó vagyok! Folytassuk a kampányt, vagy jöhet egy gyors kör?",
  "/campaign": "Országról országra haladunk. Az egység végén egy kis teszt vár!",
  "/practice": "Tipp: hibánál én mondom meg a megoldást – figyeld a buborékot!",
  "/countries": "Nyiss meg egy országot, és nézd meg a jellegzetes jeleit!",
  "/map": "Kattints egy országra a térképen a részletekért.",
  "/stats": "Itt látod, mely országokat kevered a legtöbbször."
};
const GENERIC = [
  "Sárga felezővonal Európában? Gondolj Skandináviára!",
  "Figyeld, melyik oldalon jönnek szembe az autók – ez gyakran felezi a lehetőségeket.",
  "A webcímek végződése (.pl, .cz…) sokszor azonnal elárulja az országot.",
  "A bollardok és a villanyoszlopok országonként mások – érdemes megtanulni őket!"
];
const KEY = "gt_pino_hidden";

/** Pinó végigkísér: oldalanként tippet mond a sarokban; elrejthető. */
export function PinoBuddy() {
  const path = usePathname() ?? "/";
  const [hidden, setHidden] = useState(true);
  const [open, setOpen] = useState(false);
  useEffect(() => { queueMicrotask(() => { setHidden(localStorage.getItem(KEY) === "1"); setOpen(true); }); }, [path]);
  if (hidden || path.startsWith("/practice/")) return null;
  const tip = Object.entries(TIPS).find(([k]) => path.startsWith(k))?.[1] ?? GENERIC[path.length % GENERIC.length];
  return (
    <div className="pointer-events-none fixed bottom-24 left-3 z-30 flex items-end gap-1 md:bottom-4">
      <button type="button" className="pointer-events-auto" onClick={() => setOpen((o) => !o)} aria-label={open ? "Pinó tippjének elrejtése" : "Pinó tippje"}>
        <Pino size={56} mood={open ? "idle" : "think"} />
      </button>
      {open && (
        <Bubble className="pointer-events-auto mb-6 max-w-[230px] pr-7 text-xs">
          {tip}
          <button type="button" className="absolute right-1.5 top-1.5 text-mute hover:text-ink" aria-label="Pinó elrejtése"
            onClick={() => { try { localStorage.setItem(KEY, "1"); } catch { /* */ } setHidden(true); }}><X size={14} aria-hidden /></button>
        </Bubble>
      )}
    </div>
  );
}
