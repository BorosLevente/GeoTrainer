"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui";

export interface CountryCard { id: string; iso2: string; name_hu: string; name_en: string; continent: string; questions: number; coverage: string; level: string | null }
const COVERAGE: Record<string, string> = { official: "Street View: hivatalos", partial: "Street View: részleges", none: "Nincs Street View", unknown: "Lefedettség: nem ellenőrzött" };

export function CountryBrowser({ countries }: { countries: CountryCard[] }) {
  const [q, setQ] = useState("");
  const [cont, setCont] = useState<string | null>(null);
  const continents = useMemo(() => [...new Set(countries.map((c) => c.continent))].sort((a, b) => a.localeCompare(b, "hu")), [countries]);
  const list = countries.filter((c) => (!cont || c.continent === cont) && (!q || `${c.name_hu} ${c.name_en} ${c.iso2}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="space-y-4">
      <input className="input max-w-md" placeholder="Ország keresése…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Ország keresése" />
      <div className="flex flex-wrap gap-2"><button className={`chip ${!cont ? "chip-on" : ""}`} onClick={() => setCont(null)}>Mind</button>
        {continents.map((c) => <button key={c} className={`chip ${cont === c ? "chip-on" : ""}`} onClick={() => setCont(c)}>{c}</button>)}</div>
      {!list.length && <div className="card text-sm text-mute">Nincs találat.</div>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((c) => (
        <Link key={c.id} href={`/countries/${c.iso2.toLowerCase()}`} className="card card-hover">
          <div className="flex items-start justify-between gap-2"><p className="font-medium">{c.name_hu}</p><span className="font-mono text-xs text-mute">{c.iso2}</span></div>
          <p className="text-xs text-mute">{c.name_en} · {c.continent}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone={c.questions >= 3 ? "brand" : "default"}>{c.questions} kérdés</Badge>
            {c.level && c.level !== "nincs adat" && <Badge tone="ok">{c.level}</Badge>}
            <Badge>{COVERAGE[c.coverage] ?? c.coverage}</Badge>
          </div>
        </Link>
      ))}</div>
    </div>
  );
}
