"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { filterCountries } from "@/lib/practice/filters";
import type { Country } from "@/types";
const continents = ["Afrika", "Ázsia", "Európa", "Észak-Amerika", "Dél-Amerika", "Óceánia", "Antarktisz"];
export function CountryBrowser({ countries }: { countries: Country[] }) {
  const [q, setQ] = useState(""); const [cont, setCont] = useState<string | null>(null);
  const list = useMemo(() => filterCountries(countries, q, cont), [countries, q, cont]);
  return (
    <div className="space-y-4">
      <input className="input max-w-md" placeholder="Ország keresése…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Keresés" />
      <div className="flex flex-wrap gap-2"><button className={`chip ${!cont ? "chip-on" : ""}`} onClick={() => setCont(null)}>Mind</button>
        {continents.map((c) => <button key={c} className={`chip ${cont === c ? "chip-on" : ""}`} onClick={() => setCont(c)}>{c}</button>)}</div>
      {countries.length === 0 && <div className="card text-sm text-mute">Még nincs ország az adatbázisban. Az admin felületen vehetők fel (lásd docs/CLAUDE_HANDOFF.md).</div>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((c) => (
        <Link key={c.id} href={`/countries/${c.iso2.toLowerCase()}`} className="card transition-colors hover:border-brand">
          <p className="font-medium">{c.name_hu}</p><p className="text-xs text-mute">{c.name_en} · {c.continent}</p></Link>))}</div>
    </div>
  );
}
