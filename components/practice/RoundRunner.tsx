"use client";
import Link from "next/link";
import { Pino, PinoSays } from "@/components/mascot/Pino";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, Flag, HelpCircle, Info, Lightbulb, RotateCcw, Timer, X } from "lucide-react";
import { Badge, Notice, ProgressBar, pct, secs } from "@/components/ui";
import { WorldMap } from "@/components/geo/WorldMap";
import { StreetViewPane } from "@/components/geo/StreetViewPane";
import { api, errorText } from "@/lib/client/api";
import { modeTitle } from "@/lib/practice/modes";
import type { Feedback, RoundItemView, RoundSummary, RoundView } from "@/lib/server/services/practice";

type Answer =
  | { kind: "option"; optionId: string } | { kind: "country"; countryId: string } | { kind: "region"; regionId: string }
  | { kind: "text"; text: string } | { kind: "bool"; value: boolean } | { kind: "timeout" };

interface Props { initial: RoundView; note: string | null; mapsKey: string | null; countries: { id: string; iso2: string; name: string }[] }

const CONF = [{ v: 1, label: "Tippelek" }, { v: 2, label: "Talán" }, { v: 3, label: "Biztos vagyok" }];
const REASONS = [
  { v: "incorrect", label: "Hibás a válasz vagy a magyarázat" }, { v: "ambiguous", label: "Nem egyértelmű" }, { v: "license", label: "Licenc-/forrásprobléma" },
  { v: "duplicate", label: "Duplikált kérdés" }, { v: "other", label: "Egyéb" }
];

export function RoundRunner({ initial, note, mapsKey, countries }: Props) {
  const router = useRouter();
  const [round, setRound] = useState(initial);
  const firstOpen = round.items.findIndex((i) => !i.feedback);
  const [idx, setIdx] = useState(firstOpen === -1 ? round.items.length : firstOpen);
  const [pending, setPending] = useState<Answer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [mapPick, setMapPick] = useState<string | null>(null);
  const [summary, setSummary] = useState<RoundSummary | null>(null);
  const timeLimitFor = (i: number) => { const it = round.items[i]; return it && !it.feedback && round.timeLimitS ? round.timeLimitS : null; };
  const [left, setLeft] = useState<number | null>(() => timeLimitFor(idx));
  const [reportOpen, setReportOpen] = useState(false);
  const startedAt = useRef(0);
  const finishing = useRef(false);
  const item: RoundItemView | undefined = round.items[idx];
  const deferFeedback = round.settings.feedback === "end";
  const askConfidence = !!round.settings.confidence;
  const done = idx >= round.items.length;
  const iso2ToId = useMemo(() => new Map(countries.map((c) => [c.iso2, c.id])), [countries]);
  const idToIso2 = useMemo(() => new Map(countries.map((c) => [c.id, c.iso2])), [countries]);

  // kérdésváltáskor: a kérdéshez tartozó állapot visszaállítása (renderelés közbeni igazítás, nem effektus)
  const [shownIdx, setShownIdx] = useState(idx);
  if (shownIdx !== idx) {
    setShownIdx(idx); setPending(null); setText(""); setMapPick(null); setError(null); setReportOpen(false); setLeft(timeLimitFor(idx));
  }
  // időmérés újraindítása (ref – nem okoz újrarenderelést)
  useEffect(() => { startedAt.current = performance.now(); }, [idx]);

  const submit = useCallback(async (answer: Answer, confidence: number | null = null) => {
    if (!item || item.feedback || busy) return;
    setBusy(true); setError(null);
    try {
      const r = await api<{ feedback: Feedback }>(`/api/practice/rounds/${round.id}/answer`, { body: { index: item.index, answer, timeMs: Math.round(performance.now() - startedAt.current), confidence } });
      setRound((p) => ({ ...p, items: p.items.map((it) => (it.index === item.index ? { ...it, feedback: r.feedback } : it)) }));
      setPending(null); setLeft(null);
      if (deferFeedback) setIdx((i) => i + 1);
    } catch (e) { setError(errorText(e)); }
    setBusy(false);
  }, [item, busy, round.id, deferFeedback]);

  const choose = (a: Answer) => { if (askConfidence && a.kind !== "timeout") setPending(a); else void submit(a); };

  // visszaszámlálás
  useEffect(() => {
    if (left === null || left <= 0 || !item || item.feedback) return;
    const t = setTimeout(() => { setLeft(left - 1); if (left - 1 <= 0) void submit({ kind: "timeout" }); }, 1000);
    return () => clearTimeout(t);
  }, [left, item, submit]);

  // a kör végén lezárás és összesítő (a lezárás végpontja idempotens, a már lezárt körre is az összesítőt adja)
  useEffect(() => {
    if (!done || summary || finishing.current) return;
    finishing.current = true;
    const wasFinished = round.finished;
    api<RoundSummary>(`/api/practice/rounds/${round.id}/finish`, { body: {} })
      .then((s) => { setSummary(s); if (!wasFinished) { setRound((p) => ({ ...p, finished: true })); router.refresh(); } })
      .catch((e) => { setError(errorText(e)); finishing.current = false; });
  }, [done, summary, round.finished, round.id, router]);

  // billentyűzet: 1–4 választás, Enter: tovább
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!item || (e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "SELECT") return;
      if (item.feedback && e.key === "Enter") { setIdx((i) => i + 1); return; }
      if (item.feedback || pending) return;
      const n = Number(e.key);
      if (item.presentation === "options" && n >= 1 && n <= item.choices.length) {
        const c = item.choices[n - 1];
        if (!item.removedChoiceIds.includes(c.id)) choose(item.type === "country" ? { kind: "country", countryId: c.id } : item.type === "region" ? { kind: "region", regionId: c.id } : { kind: "option", optionId: c.id });
      }
      if (item.presentation === "true_false" && (e.key === "i" || e.key === "h")) choose({ kind: "bool", value: e.key === "i" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function hint() {
    if (!item) return;
    try {
      const r = await api<{ removed: string[] }>(`/api/practice/rounds/${round.id}/hint`, { body: { index: item.index } });
      setRound((p) => ({ ...p, items: p.items.map((it) => (it.index === item.index ? { ...it, removedChoiceIds: r.removed } : it)) }));
    } catch (e) { setError(errorText(e)); }
  }

  const answered = round.items.filter((i) => i.feedback).length;
  const correctSoFar = round.items.filter((i) => i.feedback?.correct).length;

  if (done) return <SummaryView round={round} summary={summary} />;
  if (!item) return null;
  const fb = deferFeedback ? null : item.feedback;
  const optionAnswer = (id: string): Answer => (item.type === "country" ? { kind: "country", countryId: id } : item.type === "region" ? { kind: "region", regionId: id } : { kind: "option", optionId: id });

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-mute">
          <Badge tone="brand">{modeTitle(round.mode === "assignment" || round.mode === "daily" ? round.mode : round.baseMode)}</Badge>
          <span>{Math.min(idx + 1, round.items.length)} / {round.items.length}</span>
          {!deferFeedback && answered > 0 && <span>· {correctSoFar} helyes</span>}
        </div>
        {left !== null && (
          <div className={`flex items-center gap-1 rounded-full border px-3 py-1 text-sm tabular-nums ${left <= 3 ? "border-bad/60 text-bad" : "border-line"}`} role="timer" aria-live={left <= 3 ? "assertive" : "off"}>
            <Timer size={14} aria-hidden /> {left} mp
          </div>
        )}
      </div>
      <ProgressBar value={idx / round.items.length} label="Kör előrehaladása" />
      {note && idx === 0 && !item.feedback && <Notice kind="info">{note}</Notice>}

      <article className="card space-y-4" aria-labelledby="q-prompt">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {item.categoryName && <Badge>{item.categoryName}</Badge>}
          <Badge>{["", "Könnyű", "Közepes", "Nehéz"][item.difficulty] ?? ""}</Badge>
          {item.dueReview && <Badge tone="warn"><RotateCcw size={12} aria-hidden /> ismétlés</Badge>}
        </div>
        {item.streetview && (mapsKey ? <StreetViewPane location={item.streetview} apiKey={mapsKey} /> : <Notice kind="info">Street View-kérdés: a megjelenítéshez Google Maps böngészőkulcs szükséges.</Notice>)}
        {item.imageUrl && !item.streetview && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.imageUrl} alt={item.imageAlt} className="max-h-96 w-full rounded-xl object-contain" />
            {item.imageAttribution && <figcaption className="mt-1 text-xs text-mute">{item.imageAttribution}</figcaption>}
          </figure>
        )}
        <h1 id="q-prompt" className="text-xl font-semibold leading-snug">{item.prompt}</h1>

        {item.presentation === "options" && (
          <div className="grid gap-2 sm:grid-cols-2">
            {item.choices.map((c, i) => {
              const removed = item.removedChoiceIds.includes(c.id);
              const isCorrect = fb && fb.correctChoiceId === c.id;
              const isChosenWrong = fb && !fb.correct && fb.chosenId === c.id;
              const isPending = pending && "optionId" in pending ? pending.optionId === c.id : pending && "countryId" in pending ? pending.countryId === c.id : pending && "regionId" in pending ? pending.regionId === c.id : false;
              return (
                <button key={c.id} disabled={!!item.feedback || busy || removed} onClick={() => choose(optionAnswer(c.id))}
                  className={`btn h-auto min-w-0 justify-start whitespace-normal py-3 text-left font-semibold leading-snug ${removed ? "line-through opacity-40" : ""} ${isCorrect ? "border-ok bg-ok/10 text-ok" : ""} ${isChosenWrong ? "border-bad bg-bad/10 text-bad" : ""} ${isPending ? "border-brand bg-brand/10" : ""}`}>
                  <kbd className="rounded bg-bg px-1.5 text-xs text-mute">{i + 1}</kbd> {c.label}
                  {isCorrect && <Check size={16} className="ml-auto" aria-label="helyes" />}{isChosenWrong && <X size={16} className="ml-auto" aria-label="a te válaszod" />}
                </button>
              );
            })}
          </div>
        )}

        {item.presentation === "true_false" && (
          <div className="grid grid-cols-2 gap-2">
            {[true, false].map((v) => (
              <button key={String(v)} disabled={!!item.feedback || busy} onClick={() => choose({ kind: "bool", value: v })} className={`btn py-3 ${pending?.kind === "bool" && pending.value === v ? "border-brand bg-brand/10" : ""}`}>
                {v ? "Igaz" : "Hamis"} <kbd className="rounded bg-bg px-1.5 text-xs text-mute">{v ? "I" : "H"}</kbd>
              </button>
            ))}
          </div>
        )}

        {(item.presentation === "free_text" || item.presentation === "text") && (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) choose({ kind: "text", text: text.trim() }); }}>
            <label htmlFor="ans" className="sr-only">Válasz</label>
            <input id="ans" className="input" autoFocus autoComplete="off" spellCheck={false} disabled={!!item.feedback || busy} value={text} onChange={(e) => setText(e.target.value)} placeholder={item.type === "region" ? "Régió neve…" : item.type === "country" ? "Ország neve…" : "Válasz…"} maxLength={200} />
            <button className="btn btn-primary" disabled={!!item.feedback || busy || !text.trim()}>Válasz</button>
          </form>
        )}

        {item.presentation === "map" && (
          <div className="space-y-2">
            <WorldMap label="Válaszd ki az országot a térképen" initialView="europe" selectable={new Set(countries.map((c) => c.iso2))}
              disabled={!!item.feedback || busy} selected={mapPick} onSelect={(iso) => setMapPick(iso)}
              correct={fb?.correctIso2 ?? null} wrong={fb && !fb.correct && fb.chosenId ? idToIso2.get(fb.chosenId) ?? null : null} />
            {!item.feedback && (
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="map-list" className="text-sm text-mute">vagy listából:</label>
                <select id="map-list" className="input max-w-xs" value={mapPick ?? ""} onChange={(e) => setMapPick(e.target.value || null)}>
                  <option value="">Válassz országot…</option>
                  {[...countries].sort((a, b) => a.name.localeCompare(b.name, "hu")).map((c) => <option key={c.id} value={c.iso2}>{c.name}</option>)}
                </select>
                <button className="btn btn-primary" disabled={!mapPick || busy} onClick={() => mapPick && iso2ToId.get(mapPick) && choose({ kind: "country", countryId: iso2ToId.get(mapPick)! })}>
                  Tipp: {mapPick ? countries.find((c) => c.iso2 === mapPick)?.name : "—"}
                </button>
              </div>
            )}
          </div>
        )}

        {pending && !item.feedback && (
          <div className="rounded-xl border border-brand/40 bg-brand/5 p-3">
            <p className="mb-2 text-sm">Mennyire vagy biztos a válaszodban?</p>
            <div className="flex flex-wrap gap-2">
              {CONF.map((c) => <button key={c.v} className="btn" disabled={busy} onClick={() => submit(pending, c.v)}>{c.label}</button>)}
              <button className="btn btn-ghost text-mute" onClick={() => setPending(null)}>Mégse</button>
            </div>
          </div>
        )}

        {!item.feedback && round.settings.hints && item.presentation === "options" && item.choices.length > 2 && item.removedChoiceIds.length === 0 && (
          <button className="btn btn-ghost text-sm text-mute" onClick={hint} disabled={busy}><Lightbulb size={15} aria-hidden /> 50/50 segítség</button>
        )}
        {error && <Notice kind="error">{error}</Notice>}
      </article>

      {fb && <FeedbackCard fb={fb} reasons={item.reasons} />}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className="btn btn-ghost text-sm text-mute" onClick={() => setReportOpen((o) => !o)} aria-expanded={reportOpen}><Flag size={14} aria-hidden /> Hibás kérdés jelentése</button>
        {item.feedback && !deferFeedback && (
          <button className="btn btn-primary" autoFocus onClick={() => setIdx((i) => i + 1)}>{idx + 1 >= round.items.length ? "Eredmények" : "Következő"} <ChevronRight size={16} aria-hidden /></button>
        )}
      </div>
      {reportOpen && <ReportForm questionId={item.questionId} onDone={() => setReportOpen(false)} />}
    </div>
  );
}

function FeedbackCard({ fb, reasons }: { fb: Feedback; reasons: string[] }) {
  return (
    <div className="space-y-3">
    {/* Pinó reagál: hibánál buborékban mondja a megoldást */}
    <PinoSays mood={fb.correct ? "happy" : "sad"} tone={fb.correct ? "ok" : "bad"} size={72}>
      {fb.correct ? <p className="font-bold text-ok">Szuper, eltaláltad! 🎉</p>
        : <p><span className="font-bold text-bad">{fb.timedOut ? "Kifutottunk az időből!" : "Hoppá!"}</span> A megoldás: <strong>{fb.correctDisplay}</strong>. {fb.explanation.split(/(?<=\.)\s/)[0]}</p>}
    </PinoSays>
    <section className={`card space-y-3 border-l-4 ${fb.correct ? "border-l-ok" : "border-l-bad"}`} aria-live="polite">
      <p className={`flex items-center gap-2 text-lg font-semibold ${fb.correct ? "text-ok" : "text-bad"}`}>
        {fb.correct ? <Check aria-hidden /> : <X aria-hidden />}
        {fb.timedOut ? "Lejárt az idő" : fb.correct ? "Helyes!" : "Nem talált"}
      </p>
      {!fb.correct && <p className="text-sm">Helyes válasz: <strong>{fb.correctDisplay}</strong>{fb.answerText && !fb.timedOut ? <span className="text-mute"> · a te válaszod: {fb.answerText}</span> : null}</p>}
      {fb.optionExplanation && <p className="text-sm text-mute">{fb.optionExplanation}</p>}
      <p className="text-sm leading-relaxed">{fb.explanation}</p>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {fb.certainty === "fact" ? <Badge tone="ok">Ellenőrzött tény</Badge> : <Badge tone="warn"><Info size={12} aria-hidden /> Jellemző jel – nem 100%-os</Badge>}
        {fb.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">Forrás: {s.title ?? new URL(s.url).hostname}</a>)}
      </div>
      {reasons.length > 0 && (
        <details className="text-xs text-mute">
          <summary className="cursor-pointer"><HelpCircle size={12} className="mr-1 inline" aria-hidden />Miért kaptam ezt a kérdést?</summary>
          <ul className="mt-1 list-disc pl-5">{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        </details>
      )}
    </section>
    </div>
  );
}

function ReportForm({ questionId, onDone }: { questionId: string; onDone: () => void }) {
  const [reason, setReason] = useState("incorrect");
  const [details, setDetails] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | string>("idle");
  async function send() {
    setState("busy");
    try { await api("/api/reports", { body: { questionId, reason, details } }); setState("ok"); setTimeout(onDone, 1500); }
    catch (e) { setState(errorText(e)); }
  }
  return (
    <div className="card space-y-3">
      <label className="label" htmlFor="rr">Mi a probléma?</label>
      <select id="rr" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((r) => <option key={r.v} value={r.v}>{r.label}</option>)}</select>
      <textarea className="input" rows={3} maxLength={1000} placeholder="Részletek (opcionális, forrással együtt a leghasznosabb)" value={details} onChange={(e) => setDetails(e.target.value)} aria-label="Részletek" />
      {state === "ok" ? <Notice kind="success">Köszönjük! A moderátorok átnézik.</Notice> : state !== "idle" && state !== "busy" ? <Notice kind="error">{state}</Notice> : null}
      <div className="flex gap-2"><button className="btn btn-primary" disabled={state === "busy" || state === "ok"} onClick={send}>Jelentés küldése</button><button className="btn" onClick={onDone}>Mégse</button></div>
    </div>
  );
}

function SummaryView({ round, summary }: { round: RoundView; summary: RoundSummary | null }) {
  const wrong = round.items.filter((i) => i.feedback && !i.feedback.correct);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section className="card text-center">
        {summary && <div className="mb-2 flex justify-center"><Pino mood={summary.accuracy >= 0.7 ? "happy" : summary.accuracy >= 0.4 ? "idle" : "sad"} size={90} /></div>}
        <p className="text-xs uppercase tracking-wide text-mute">{modeTitle(round.mode === "assignment" || round.mode === "daily" ? round.mode : round.baseMode)} · kör vége</p>
        {summary ? (
          <>
            <p className="mt-2 text-5xl font-semibold tabular-nums">{summary.correct}<span className="text-2xl text-mute"> / {summary.answered}</span></p>
            <p className="mt-1 text-mute">{pct(summary.accuracy)} pontosság · átlagosan {secs(summary.avgTimeMs)} / kérdés</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
              {summary.lucky > 0 && <Badge tone="warn">{summary.lucky} szerencsés tipp</Badge>}
              {summary.timeouts > 0 && <Badge tone="bad">{summary.timeouts} időtúllépés</Badge>}
              {summary.answered < summary.total && <Badge>{summary.total - summary.answered} megválaszolatlan</Badge>}
            </div>
          </>
        ) : <p className="mt-2 text-mute" role="status">Eredmény összesítése…</p>}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href="/practice" className="btn btn-primary">Új kör</Link>
          <Link href="/campaign" className="btn">Kampány</Link>
          {wrong.length > 0 && <Link href="/practice?mode=mistakes&autostart=1" className="btn"><RotateCcw size={16} aria-hidden /> Hibák ismétlése</Link>}
          <Link href="/stats" className="btn">Statisztikák</Link>
        </div>
      </section>
      <section className="card">
        <h2 className="mb-3 font-semibold">Kérdések áttekintése</h2>
        <ol className="space-y-3">
          {round.items.map((it) => (
            <li key={it.index} className="border-b border-line/60 pb-3 last:border-0">
              <p className="flex items-start gap-2 text-sm">
                {it.feedback ? (it.feedback.correct ? <Check size={16} className="mt-0.5 shrink-0 text-ok" aria-label="helyes" /> : <X size={16} className="mt-0.5 shrink-0 text-bad" aria-label="hibás" />) : <span className="w-4 shrink-0 text-mute">–</span>}
                <span>{it.prompt}</span>
              </p>
              {it.feedback && <p className="ml-6 mt-1 text-xs text-mute">Helyes: <span className="text-ink">{it.feedback.correctDisplay}</span>{!it.feedback.correct && it.feedback.answerText ? ` · te: ${it.feedback.answerText}` : ""} — {it.feedback.explanation}</p>}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
