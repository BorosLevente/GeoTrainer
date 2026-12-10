"use client";
import { useCallback, useMemo, useState } from "react";
import { BookOpen, Search } from "lucide-react";
import { GuideSheet } from "./GuideSheet";

interface Entry { iso2: string; name: string; id?: string; continent: string; items: number }
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Tananyag-könyvtár: kontinensenként csoportosított országútmutatók, kereséssel; kattintásra oldallap nyílik. */
export function GuideLibrary({ entries }: { entries: Entry[] }) {
  const [q, setQ] = useState("");
  const [cont, setCont] = useState<string | null>(null);
  const [open, setOpen] = useState<Entry | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const continents = useMemo(() => [...new Set(entries.map((e) => e.continent))], [entries]);
  const shown = entries.filter((e) => (!cont || e.continent === cont) && (!q || norm(e.name).includes(norm(q)) || e.iso2.toLowerCase() === q.toLowerCase()));
  return (
    <div className="space-y-4">
      {open && <GuideSheet iso2={open.iso2} name={open.name} countryId={open.id} onClose={close} />}
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Ország keresése</span>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" aria-hidden />
          <input className="input pl-9" placeholder="Ország keresése, pl. Japán" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <button type="button" className={`chip ${!cont ? "chip-on" : ""}`} onClick={() => setCont(null)}>Mind ({entries.length})</button>
        {continents.map((c) => <button key={c} type="button" className={`chip ${cont === c ? "chip-on" : ""}`} onClick={() => setCont(c)}>{c}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((e) => (
          <button key={e.iso2} type="button" onClick={() => setOpen(e)} className="card card-hover flex items-center gap-3 p-4 text-left">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink font-extrabold text-white">{e.iso2}</span>
            <span className="min-w-0"><span className="block truncate font-extrabold">{e.name}</span>
              <span className="flex items-center gap-1 text-xs text-mute"><BookOpen size={12} aria-hidden /> {e.items} tipp</span></span>
          </button>
        ))}
        {!shown.length && <p className="col-span-full text-mute">Nincs találat.</p>}
      </div>
    </div>
  );
}
