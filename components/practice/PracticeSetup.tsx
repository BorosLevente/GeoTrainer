"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarCheck, Check, Globe2, Image as ImageIcon, Keyboard, Layers, MapPin, Play, RotateCcw, Scale, Search, SlidersHorizontal, X, Zap } from "lucide-react";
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

function Step({ n, title, children, hint }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-3" aria-labelledby={`step-${n}`}>
      <div className="flex items-baseline gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-sm font-extrabold text-white">{n}</span>
        <div><h2 id={`step-${n}`} className="text-lg">{title}</h2>{hint && <p className="text-xs text-mute">{hint}</p>}</div></div>
      {children}
    </section>
  );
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

  const usesCountries = mode !== "region" && mode !== "daily";
  const continents = useMemo(() => [...new Set(countries.map((c) => c.continent))].sort((a, b) => a.localeCompare(b, "hu")), [countries]);
  const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const shown = countries.filter((c) => (!continent || c.continent === continent) && (!query || norm(c.name).includes(norm(query)) || c.iso2.toLowerCase() === query.toLowerCase()));
  const chosen = countries.filter((c) => countryIds.includes(c.id));
  // Elérhető kérdések (becslés a jóváhagyott kérdésszámokból; egy országnál a „melyik ország?” kérdések kiesnek)
  const available = !usesCountries ? 30 : countryIds.length
    ? chosen.reduce((n, c) => n + c.questions, 0) * (countryIds.length === 1 ? 0.6 : 1)
    : countries.filter((c) => !continent || c.continent === continent).reduce((n, c) => n + c.questions, 0);
  const maxCount = Math.max(3, Math.min(50, Math.floor(available)));
  const effCount = Math.min(count, maxCount);
  const toggle = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  const info = MODE_INFO.find((m) => m.key === mode);
  const compareInvalid = mode === "compare" && countryIds.length < 2;

  async function start() {
    setBusy(true); setError(null);
    try {
      const body = {
        mode, countryIds: usesCountries ? countryIds : [], continent: usesCountries && continent && !countryIds.length ? continent : null,
        regionCountryId: mode === "region" ? regionCountryId || null : null, categoryIds: mode === "daily" ? [] : categoryIds,
        difficulty, count: mode === "daily" ? 5 : effCount, timeLimitS: mode === "lightning" ? timeLimit ?? 10 : timeLimit, hints, feedback, confidence
      };
      const r = await api<{ sessionId: string; limitedMessage: string | null }>("/api/practice/rounds", { body });
      router.push(`/practice/${r.sessionId}${r.limitedMessage ? `?note=${encodeURIComponent(r.limitedMessage)}` : ""}`);
    } catch (e) { setError(errorText(e)); setBusy(false); }
  }
  useEffect(() => {
    if (initial.autostart && !started.current) { started.current = true; void start(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const MAIN = ["clue", "lightning", "free_text", "mistakes"];
  const modeCard = (m: (typeof MODE_INFO)[number]) => {
    const Icon = ICONS[m.icon as keyof typeof ICONS] ?? Search;
    const on = mode === m.key;
    return (
      <button key={m.key} role="radio" aria-checked={on} onClick={() => setMode(m.key)}
        className={`flex items-start gap-3 rounded-2xl border-2 p-3 text-left transition ${on ? "border-brand bg-brand/5" : "border-line bg-panel hover:border-brand/40"}`}>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${on ? "bg-brand text-white" : "bg-panel2 text-mute"}`}><Icon size={18} aria-hidden /></span>
        <span className="min-w-0"><span className="block font-extrabold">{m.title}</span><span className="block text-xs text-mute">{m.description}</span></span>
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Step n={1} title="Hogyan gyakorolsz?" hint="A „Vegyes kérdések” a legjobb kezdésnek.">
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Gyakorlási mód">
          {MODE_INFO.filter((m) => MAIN.includes(m.key)).map(modeCard)}
        </div>
        <details className="group">
          <summary className="cursor-pointer text-sm font-bold text-accent">További módok (összehasonlítás, régiók, térkép, képes, napi kihívás)</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="További módok">
            {MODE_INFO.filter((m) => !MAIN.includes(m.key) && (!m.needsMaps || mapsAvailable)).map(modeCard)}
            <button role="radio" aria-checked={mode === "daily"} onClick={() => setMode("daily")}
              className={`flex items-start gap-3 rounded-2xl border-2 p-3 text-left ${mode === "daily" ? "border-brand bg-brand/5" : "border-line bg-panel hover:border-brand/40"}`}>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${mode === "daily" ? "bg-brand text-white" : "bg-panel2 text-mute"}`}><CalendarCheck size={18} aria-hidden /></span>
              <span><span className="block font-extrabold">Napi kihívás</span><span className="block text-xs text-mute">5 kérdés, ma mindenkinek ugyanaz.</span></span>
            </button>
          </div>
        </details>
      </Step>

      {usesCountries && (
        <Step n={2} title="Mely országokból?" hint={mode === "compare" ? "Válassz legalább két összetéveszthető országot." : "Ha nem választasz, az egész világból (vagy a kiválasztott kontinensről) jönnek kérdések."}>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`chip ${!continent && !countryIds.length ? "chip-on" : ""}`} onClick={() => { setContinent(""); setCountryIds([]); }}><Globe2 size={12} className="mr-1 inline" aria-hidden />Egész világ</button>
            {continents.map((c) => <button key={c} type="button" className={`chip ${continent === c ? "chip-on" : ""}`} onClick={() => setContinent(continent === c ? "" : c)}>{c}</button>)}
          </div>
          {chosen.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-brand/5 p-2" aria-label="Kiválasztott országok">
              {chosen.map((c) => <button key={c.id} type="button" className="chip chip-on" onClick={() => setCountryIds(toggle(countryIds, c.id))} aria-label={`${c.name} eltávolítása`}>{c.name} <X size={11} className="inline" aria-hidden /></button>)}
              <button type="button" className="ml-auto text-xs font-bold text-mute hover:text-bad" onClick={() => setCountryIds([])}>Összes törlése</button>
            </div>
          )}
          <label className="relative block">
            <span className="sr-only">Ország keresése</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" aria-hidden />
            <input className="input pl-9" placeholder="Keress országot, pl. Magyarország" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Ország keresése" />
          </label>
          <div className="grid max-h-72 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
            {shown.map((c) => {
              const on = countryIds.includes(c.id);
              return (
                <button key={c.id} type="button" aria-pressed={on} onClick={() => setCountryIds(toggle(countryIds, c.id))}
                  className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left text-sm transition ${on ? "border-brand bg-brand/10 font-extrabold" : "border-line bg-panel hover:border-brand/40"}`}>
                  <span className="truncate">{c.name}</span>
                  {on ? <Check size={14} className="shrink-0 text-brand" aria-hidden /> : <span className="shrink-0 text-[11px] text-mute">{c.questions}</span>}
                </button>
              );
            })}
            {!shown.length && <p className="col-span-full text-sm text-mute">Nincs találat.</p>}
          </div>
        </Step>
      )}

      {mode === "region" && (
        <Step n={2} title="Melyik ország régiói?">
          {regionCountries.length ? (
            <select id="rc" aria-label="Ország" className="input max-w-xs" value={regionCountryId} onChange={(e) => setRegionCountryId(e.target.value)}>
              {regionCountries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          ) : <p className="text-sm text-mute">Még nincs régióadat az adatbázisban.</p>}
        </Step>
      )}

      {mode !== "daily" && (
        <Step n={mode === "region" || usesCountries ? 3 : 2} title="Hány kérdés?" hint={`Ehhez a választáshoz kb. ${Math.floor(available)} kérdés érhető el.`}>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Kérdések száma">
            {[5, 10, 20, 30, 50].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={effCount === n} disabled={n > maxCount}
                className={`min-w-14 rounded-xl border-2 px-3 py-2 font-extrabold transition disabled:opacity-35 ${effCount === n ? "border-brand bg-brand text-white" : "border-line bg-panel hover:border-brand/40"}`}
                onClick={() => setCount(n)}>{n}</button>
            ))}
            {![5, 10, 20, 30, 50].includes(maxCount) && maxCount < 50 && (
              <button type="button" role="radio" aria-checked={effCount === maxCount} onClick={() => setCount(maxCount)}
                className={`rounded-xl border-2 px-3 py-2 font-extrabold ${effCount === maxCount ? "border-brand bg-brand text-white" : "border-line bg-panel"}`}>Mind ({maxCount})</button>
            )}
          </div>
          <details>
            <summary className="flex cursor-pointer items-center gap-1.5 text-sm font-bold text-accent"><SlidersHorizontal size={14} aria-hidden /> További beállítások</summary>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <span className="label">Nehézség</span>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Nehézség">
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
              <div className="sm:col-span-2">
                <span className="label">Csak ezek a témák (üresen: mind)</span>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => <button key={c.id} className={`chip ${categoryIds.includes(c.id) ? "chip-on" : ""}`} aria-pressed={categoryIds.includes(c.id)} onClick={() => setCategoryIds(toggle(categoryIds, c.id))}>{c.name}</button>)}
                </div>
              </div>
              <fieldset className="space-y-2 text-sm sm:col-span-2">
                <legend className="label">Segítségek</legend>
                <label className="flex items-center gap-2"><input type="checkbox" checked={hints} onChange={(e) => setHints(e.target.checked)} /> 50/50 segítség</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={confidence} onChange={(e) => setConfidence(e.target.checked)} /> Magabiztosság jelölése válaszonként</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={feedback === "end"} onChange={(e) => setFeedback(e.target.checked ? "end" : "immediate")} /> Visszajelzés csak a kör végén</label>
              </fieldset>
            </div>
          </details>
        </Step>
      )}

      {/* Mindig látható indítósáv */}
      <div className="sticky bottom-20 z-30 md:bottom-4">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-3 rounded-2xl border-2 border-line bg-panel/95 p-3 shadow-glass backdrop-blur">
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-extrabold">{mode === "daily" ? "Napi kihívás" : info?.title} · {mode === "daily" ? 5 : effCount} kérdés</p>
            <p className="truncate text-xs text-mute">{!usesCountries ? (mode === "region" ? regionCountries.find((c) => c.id === regionCountryId)?.name ?? "" : "Mindenkinek ugyanaz") : chosen.length ? chosen.map((c) => c.name).join(", ") : continent || "Egész világ"}</p>
          </div>
          {error && <div className="w-full"><Notice kind="error">{error}</Notice></div>}
          <button className="btn btn-primary px-6 py-3" disabled={busy || compareInvalid} onClick={start}><Play size={16} aria-hidden /> {busy ? "Összeállítás…" : compareInvalid ? "Válassz 2+ országot" : "Indulás"}</button>
        </div>
      </div>
    </div>
  );
}
