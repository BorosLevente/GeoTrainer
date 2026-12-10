"use client";
import { useCallback, useState } from "react";
import { GuideSheet } from "@/components/guides/GuideSheet";
import { WorldMap } from "./WorldMap";

/** Szekvenciális skála (egy árnyalat, sötét felületen sötétből világosba): nagyobb tudás = világosabb kék. */
const LEVELS = [
  { key: "kezdő", color: "#cfe7e2" }, { key: "fejlődő", color: "#6fb8ab" }, { key: "magabiztos", color: "#2a6f9e" }, { key: "mester", color: "#0b6b60" }
];
interface Row { id: string; iso2: string; name: string; level: string | null; questions: number; score: number | null; answers: number }

export function MapExplorer({ countries }: { countries: Row[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const sel = countries.find((c) => c.iso2 === open);
  const fills: Record<string, string> = {}, titles: Record<string, string> = {};
  for (const c of countries) {
    const l = LEVELS.find((x) => x.key === c.level);
    fills[c.iso2] = l?.color ?? "#d9ccb3";
    titles[c.iso2] = `${c.name} – ${c.level && c.level !== "nincs adat" ? `${c.level} (${c.answers} válasz)` : "nincs adat"} · ${c.questions} kérdés`;
  }
  const known = new Set(countries.map((c) => c.iso2));
  return (
    <div className="space-y-4">
      {sel && <GuideSheet iso2={sel.iso2} name={sel.name} countryId={sel.id} onClose={close} />}
      <WorldMap label="Tudástérkép: országok tudásszint szerint színezve" fills={fills} titles={titles} selectable={known} onSelect={(iso) => setOpen(iso)} initialView="europe" />
      <div className="flex flex-wrap items-center gap-4 text-xs text-mute" aria-label="Jelmagyarázat">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-[#d9ccb3]" /> adatbázisban, nincs adat</span>
        {LEVELS.map((l) => <span key={l.key} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: l.color }} /> {l.key}</span>)}
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-[#ffffff]" /> nincs az adatbázisban</span>
      </div>
      <details className="card text-sm">
        <summary className="cursor-pointer font-medium">Táblázatos nézet</summary>
        <table className="table mt-3"><thead><tr><th>Ország</th><th>Tudásszint</th><th>Válasz</th><th>Kérdés</th></tr></thead>
          <tbody>{[...countries].sort((a, b) => a.name.localeCompare(b.name, "hu")).map((c) => (
            <tr key={c.iso2}><td><button type="button" onClick={() => setOpen(c.iso2)} className="font-bold hover:text-brand">{c.name}</button></td><td>{c.level ?? "nincs adat"}</td><td>{c.answers}</td><td>{c.questions}</td></tr>
          ))}</tbody></table>
      </details>
    </div>
  );
}
