"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WorldMap } from "./WorldMap";

/** Szekvenciális skála (egy árnyalat, sötét felületen sötétből világosba): nagyobb tudás = világosabb kék. */
const LEVELS = [
  { key: "kezdő", color: "#0c4a6e" }, { key: "fejlődő", color: "#0369a1" }, { key: "magabiztos", color: "#0ea5e9" }, { key: "mester", color: "#7dd3fc" }
];
interface Row { iso2: string; name: string; level: string | null; questions: number; score: number | null; answers: number }

export function MapExplorer({ countries }: { countries: Row[] }) {
  const router = useRouter();
  const fills: Record<string, string> = {}, titles: Record<string, string> = {};
  for (const c of countries) {
    const l = LEVELS.find((x) => x.key === c.level);
    fills[c.iso2] = l?.color ?? "#273044";
    titles[c.iso2] = `${c.name} – ${c.level && c.level !== "nincs adat" ? `${c.level} (${c.answers} válasz)` : "nincs adat"} · ${c.questions} kérdés`;
  }
  const known = new Set(countries.map((c) => c.iso2));
  return (
    <div className="space-y-4">
      <WorldMap label="Tudástérkép: országok tudásszint szerint színezve" fills={fills} titles={titles} selectable={known} onSelect={(iso) => router.push(`/countries/${iso.toLowerCase()}`)} initialView="europe" />
      <div className="flex flex-wrap items-center gap-4 text-xs text-mute" aria-label="Jelmagyarázat">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-[#273044]" /> adatbázisban, nincs adat</span>
        {LEVELS.map((l) => <span key={l.key} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: l.color }} /> {l.key}</span>)}
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-[#141b29]" /> nincs az adatbázisban</span>
      </div>
      <details className="card text-sm">
        <summary className="cursor-pointer font-medium">Táblázatos nézet</summary>
        <table className="table mt-3"><thead><tr><th>Ország</th><th>Tudásszint</th><th>Válasz</th><th>Kérdés</th></tr></thead>
          <tbody>{[...countries].sort((a, b) => a.name.localeCompare(b.name, "hu")).map((c) => (
            <tr key={c.iso2}><td><Link href={`/countries/${c.iso2.toLowerCase()}`} className="hover:text-brand">{c.name}</Link></td><td>{c.level ?? "nincs adat"}</td><td>{c.answers}</td><td>{c.questions}</td></tr>
          ))}</tbody></table>
      </details>
    </div>
  );
}
