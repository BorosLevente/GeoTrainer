"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarCheck, Image as ImageIcon, Keyboard, Layers, MapPin, Play, RotateCcw, Scale, Search, Zap } from "lucide-react";
import { Notice } from "@/components/Notice";
import { api, errorText } from "@/lib/client/api";
import { MODE_INFO } from "@/lib/practice/modes";

const ICONS = { Search, Scale, RotateCcw, Zap, Keyboard, Layers, MapPin, Image: ImageIcon } as const;

interface C { id: string; iso2: string; name: string; continent: string; questions: number }
interface Props {
  countries: C[]; categories: { id: string; name: string }[]; regionCountries: { id: string; name: string }[]; mapsAvailable: boolean;
  defaults: { confidence: boolean; feedback: "immediate" | "end" };
  initial: { mode?: string; countryIds: string[]; categoryIds: string[]; count?: number; autostart: boolean };
}

export function PracticeSetup({ countries, categories, regionCountries, mapsAvailable, defaults, initial }: Props) {
  const router = useRouter();
  const validMode = (m?: string) => (m && (m === "daily" || MODE_INFO.some((x) => x.key === m)) ? m : "clue");
  const [mode, setMode] = useState(validMode(initial.mode));
  const [countryIds, setCountryIds] = useState<string[]>(initial.countryIds.filter((id) => countries.some((c) => c.id === id)));
  const [categoryIds, setCategoryIds] = useState<string[]>(initial.categoryIds);
  const [continent, setContinent] = useState<string>("");
  const [regionCountryId, setRegionCountryId] = useState(regionCountries[0]?.id ?? "");
  const [difficulty, setDifficulty] = useState<number | null>(null);
  const [count, setCount] = useState(initial.count && initial.count >= 1 && initial.count <= 50 ? initial.count : 10);
  const [timeLimit, setTimeLimit] = useState<number | null>(null);
  const [hints, setHints] = useState(false);
  const [feedback, setFeedback] = useState(defaults.feedback);
  const [confidence, setConfidence] = useState(defaults.confidence);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const continents = useMemo(() => [...new Set(countries.map((c) => c.continent))].sort((a, b) => a.localeCompare(b, "hu")), [countries]);
  const shown = countries.filter((c) => (!continent || c.continent === continent) && (!query || c.name.toLowerCase().includes(query.toLowerCase()) || c.iso2.toLowerCase() === query.toLowerCase()));
  const toggle = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  const info = MODE_INFO.find((m) => m.key === mode);
  const usesCountries = mode !== "region" && mode !== "daily";
  const compareInvalid = mode === "compare" && countryIds.length < 2;

  async function start() {
    setBusy(true); setError(null);
    try {
      const body = {
        mode, countryIds: usesCountries ? countryIds : [], continent: usesCountries && continent && !countryIds.length ? continent : null,
        regionCountryId: mode === "region" ? regionCountryId || null : null, categoryIds: mode === "daily" ? [] : categoryIds,
        difficulty, count: mode === "daily" ? 5 : count, timeLimitS: mode === "lightning" ? timeLimit ?? 10 : timeLimit, hints, feedback, confidence
      };
      const r = await api<{ sessionId: string; limitedMessage: string | null }>("/api/practice/rounds", { body });
      router.push(`/practice/${r.sessionId}${r.limitedMessage ? `?note=${encodeURIComponent(r.limitedMessage)}` : ""}`);
    } catch (e) { setError(errorText(e)); setBusy(false); }
  }
  useEffect(() => {
    if (initial.autostart && !started.current) { started.current = true; void start(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <section aria-labelledby="modes-h">
          <h2 id="modes-h" className="sr-only">Gyakorlási módok</h2>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Gyakorlási mód">
            {/* Google Maps-kulcs nélkül a Street View mód nem jelenik meg (a felhasználónak nem kell tudnia a kulcsról) */}
            {MODE_INFO.filter((m) => !m.needsMaps || mapsAvailable).map((m) => {
              const Icon = ICONS[m.icon as keyof typeof ICONS] ?? Search;
              const disabled = m.needsMaps && !mapsAvailable;
              const on = mode === m.key;
              return (
                <button key={m.key} role="radio" aria-checked={on} disabled={disabled} onClick={() => setMode(m.key)}
                  className={`card card-hover text-left ${on ? "border-brand bg-brand/5" : ""} ${disabled ? "opacity-60" : ""}`}>
                  <div className="flex items-center gap-2"><Icon size={18} className={on ? "text-brand" : "text-mute"} aria-hidden /><span className="font-medium">{m.title}</span></div>
                  <p className="mt-1 text-sm text-mute">{m.description}</p>
                  {disabled && <p className="mt-2 text-xs text-amber-300">Nem elérhető: hiányzik a Google Maps API-kulcs (docs/GOOGLE_MAPS_SETUP.md).</p>}
                </button>
              );
            })}
            <button role="radio" aria-checked={mode === "daily"} onClick={() => setMode("daily")} className={`card card-hover text-left sm:col-span-2 ${mode === "daily" ? "border-brand bg-brand/5" : ""}`}>
              <div className="flex items-center gap-2"><CalendarCheck size={18} className={mode === "daily" ? "text-brand" : "text-mute"} aria-hidden /><span className="font-medium">Napi kihívás</span></div>
              <p className="mt-1 text-sm text-mute">5 kérdés, ma mindenkinek ugyanaz. Szűrők nélkül.</p>
            </button>
          </div>
        </section>

        {usesCountries && (
          <section className="card" aria-labelledby="countries-h">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="countries-h" className="font-semibold">Országok {countryIds.length > 0 && <span className="text-sm font-normal text-mute">({countryIds.length} kiválasztva)</span>}</h2>
              {countryIds.length > 0 && <button className="text-sm text-brand hover:underline" onClick={() => setCountryIds([])}>Kijelölés törlése</button>}
            </div>
            <p className="mb-3 text-xs text-mute">{mode === "compare" ? "Válassz legalább két összetéveszthető országot." : "Üresen hagyva minden ország szerepelhet."}</p>
            <div className="mb-3 flex flex-wrap gap-2">
              <input className="input max-w-xs" placeholder="Keresés (név vagy ISO-kód)" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Ország keresése" />
              <select className="input max-w-[12rem]" value={continent} onChange={(e) => setContinent(e.target.value)} aria-label="Kontinens">
                <option value="">Minden kontinens</option>{continents.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex max-h-64 flex-wrap gap-2 overflow-y-auto">
              {shown.map((c) => (
                <button key={c.id} className={`chip ${countryIds.includes(c.id) ? "chip-on" : ""}`} aria-pressed={countryIds.includes(c.id)} onClick={() => setCountryIds(toggle(countryIds, c.id))}
                  title={`${c.questions} jóváhagyott kérdés`}>{c.name} <span className="opacity-60">{c.questions}</span></button>
              ))}
              {!shown.length && <p className="text-sm text-mute">Nincs találat.</p>}
            </div>
          </section>
        )}

        {mode === "region" && (
          <section className="card">
            <label className="label" htmlFor="rc">Ország, amelynek régióit gyakorlod</label>
            {regionCountries.length ? (
              <select id="rc" className="input max-w-xs" value={regionCountryId} onChange={(e) => setRegionCountryId(e.target.value)}>
                {regionCountries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            ) : <p className="text-sm text-mute">Még nincs régióadat az adatbázisban.</p>}
          </section>
        )}

        {mode !== "daily" && (
          <section className="card">
            <h2 className="mb-3 font-semibold">Kategóriák</h2>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => <button key={c.id} className={`chip ${categoryIds.includes(c.id) ? "chip-on" : ""}`} aria-pressed={categoryIds.includes(c.id)} onClick={() => setCategoryIds(toggle(categoryIds, c.id))}>{c.name}</button>)}
            </div>
          </section>
        )}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <div className="card space-y-4">
          <div><p className="text-xs uppercase tracking-wide text-mute">Kiválasztott mód</p><p className="text-lg font-semibold">{mode === "daily" ? "Napi kihívás" : info?.title}</p></div>
          {mode !== "daily" && (
            <>
              <div>
                <label className="label" htmlFor="count">Kérdések száma: <span className="text-ink">{count}</span></label>
                <input id="count" type="range" min={3} max={30} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full accent-sky-400" />
              </div>
              <div>
                <span className="label">Nehézség</span>
                <div className="flex gap-2" role="radiogroup" aria-label="Nehézség">
                  {[null, 1, 2, 3].map((d) => <button key={String(d)} role="radio" aria-checked={difficulty === d} className={`chip ${difficulty === d ? "chip-on" : ""}`} onClick={() => setDifficulty(d)}>{d === null ? "Adaptív" : ["", "Könnyű", "Közepes", "Nehéz"][d]}</button>)}
                </div>
              </div>
              <div>
                <label className="label" htmlFor="tl">Időkorlát kérdésenként</label>
                <select id="tl" className="input" value={timeLimit ?? ""} onChange={(e) => setTimeLimit(e.target.value ? Number(e.target.value) : null)}>
                  <option value="">{mode === "lightning" ? "10 mp (alapértelmezett)" : "Nincs"}</option>
                  {[5, 8, 15, 30, 60].map((t) => <option key={t} value={t}>{t} mp</option>)}
                </select>
              </div>
            </>
          )}
          <fieldset className="space-y-2 text-sm">
            <legend className="label">Beállítások</legend>
            <label className="flex items-center gap-2"><input type="checkbox" checked={hints} onChange={(e) => setHints(e.target.checked)} /> 50/50 segítség (a helyes válasz nem számít „biztos tudásnak”)</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={confidence} onChange={(e) => setConfidence(e.target.checked)} /> Magabiztosság jelölése válaszonként</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={feedback === "end"} onChange={(e) => setFeedback(e.target.checked ? "end" : "immediate")} /> Visszajelzés csak a kör végén</label>
          </fieldset>
          {error && <Notice kind="error">{error}</Notice>}
          <button className="btn btn-primary w-full py-3" disabled={busy || compareInvalid} onClick={start}><Play size={16} aria-hidden /> {busy ? "Kör összeállítása…" : "Kör indítása"}</button>
          {compareInvalid && <p className="text-xs text-mute">Az összehasonlításhoz válassz legalább két országot.</p>}
        </div>
      </aside>
    </div>
  );
}
