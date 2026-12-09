"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { classifyError, friendlyError } from "@/lib/errors";
import { buildQuiz, filterCountries, filterQuestions } from "@/lib/practice/filters";
import { normalizeText } from "@/lib/practice/normalize";
import { buildAttemptRow, canAdvance, type SaveStatus } from "@/lib/practice/persistence";
import { currentQuestion, nextQuestion, startSession, submitAnswer, summarizeSaved, type SessionState } from "@/lib/practice/session";
import { SessionTracker } from "@/lib/practice/tracker";
import { Notice } from "./Notice";
import type { Category, Country, Mode, PracticeSettings, Question, QuestionType } from "@/types";

const typeLabels: Record<QuestionType, string> = { image: "Képes", multiple_choice: "Feleletválasztós", true_false: "Igaz-hamis", text: "Szöveges" };
const modeLabels: Record<Mode, string> = { single: "Egy ország", compare: "Összehasonlítás", random: "Véletlenszerű" };

export function PracticeClient({ countries, categories, questions, initialMode, initialCountry }: { countries: Country[]; categories: Category[]; questions: Question[]; initialMode: Mode; initialCountry?: string }) {
  const sb = useMemo(() => createClient(), []);
  const [s, setS] = useState<PracticeSettings>({ mode: initialMode, countryIds: initialCountry ? [initialCountry] : [], categoryIds: [], difficulty: null, count: 10, types: [] });
  const [search, setSearch] = useState("");
  const [state, setState] = useState<SessionState | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  // Mentési állapot kérdésenként: a UI csak akkor tekinti sikeresnek a választ, ha az adatbázis elfogadta.
  const [saveStatus, setSaveStatus] = useState<Record<string, SaveStatus>>({});
  const [saveError, setSaveError] = useState<{ text: string; authExpired: boolean } | null>(null);
  const [finishStatus, setFinishStatus] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [leaveMsg, setLeaveMsg] = useState<string | null>(null); // a megszakítás/új gyakorlás elutasításának oka
  const [aborting, setAborting] = useState(false);
  // A mentésre váró sorok, a zárolás és a "megválaszolt" jelölések egy helyen (lib/practice/tracker.ts) – lásd ott az alapelveket.
  const [tracker] = useState(() => new SessionTracker());
  const mounted = useRef(true);
  const startLock = useRef(false); // dupla kattintás elleni védelem a munkamenet indításánál (a `starting` state csak újrarenderelés után él)
  const shownAt = useRef(0); // a kérdés megjelenésének időpontja (performance.now) – minden kérdésnél ugyanígy mérjük

  const available = useMemo(() => filterQuestions(questions, s).length, [questions, s]);
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const maxCountries = s.mode === "single" ? 1 : 99;
  const q = state ? currentQuestion(state) : null;
  const answered = q && state ? state.answers.find((a) => a.questionId === q.id) : undefined;
  const hasUnsaved = Object.values(saveStatus).some((v) => v !== "saved");

  const sync = () => { if (mounted.current) setSaveStatus(tracker.statuses()); };

  useEffect(() => {
    mounted.current = true;
    // Navigációkor (komponens-eltávolítás) a még mentetlen sorokat egy utolsó, idempotens mentéssel megpróbáljuk elküldeni.
    return () => { mounted.current = false; tracker.flushPending(sb); };
  }, [tracker, sb]);

  useEffect(() => {
    if (!hasUnsaved) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [hasUnsaved]);

  function resetUi() {
    setState(null); setSessionId(null); setPicked(null); setText(""); setSaveStatus({}); setSaveError(null); setFinishStatus("idle"); setLeaveMsg(null); setAborting(false);
  }
  /** Teljes törlés – csak akkor hívjuk, ha nincs mentetlen/folyamatban lévő válasz (lásd abort), vagy a munkamenet már lezárult. */
  function reset() { tracker.clear(); resetUi(); }

  async function start() {
    if (starting || startLock.current) return;
    if (tracker.abortGuard() !== "ok") return setError("Egy korábbi gyakorlás válaszainak mentése még nem fejeződött be.");
    startLock.current = true;
    setError(null); setStarting(true);
    try {
      const quiz = buildQuiz(questions, s);
      if (!quiz.length) return setError("A választott beállításokhoz nincs kérdés. Válassz más szűrőt, vagy kérd meg az admint, hogy töltsön fel kérdéseket.");
      const { data: { user }, error: ue } = await sb.auth.getUser();
      if (ue || !user) return setError("A munkameneted lejárt. Jelentkezz be újra.");
      const { data, error: e } = await sb.from("practice_sessions").insert({ user_id: user.id, mode: s.mode, settings: s }).select("id").single();
      if (e || !data) return setError(friendlyError(e, "A munkamenet létrehozása"));
      if (!mounted.current) return;
      tracker.begin(data.id); // új munkamenet: nincs régi kérdéshez kötött zárolás vagy "megválaszolt" jelölés
      resetUi(); setSessionId(data.id); setState(startSession(quiz)); shownAt.current = performance.now();
    } catch (e) { if (mounted.current) setError(friendlyError(e, "A gyakorlás indítása")); }
    finally { startLock.current = false; if (mounted.current) setStarting(false); }
  }

  function resolveCountry(label: string) {
    const n = normalizeText(label);
    return countries.find((c) => normalizeText(c.name_hu) === n || normalizeText(c.name_en) === n)?.id ?? null;
  }

  /** Mentés / újrapróbálás. A sor hiba esetén megmarad; sikeres mentés után a tracker törli. */
  async function persist(questionId: string) {
    const sid = tracker.sessionId;
    setSaveError(null);
    const pendingSave = tracker.save(sb, questionId); // a "saving" állapotot szinkron beállítja
    sync();
    const out = await pendingSave;
    if (out.kind === "skipped" || out.kind === "stale" || !mounted.current || tracker.sessionId !== sid) return;
    sync();
    if (out.kind === "failed") setSaveError({ text: out.error, authExpired: out.authExpired });
    else setLeaveMsg(null);
  }

  async function answer(value: string, label: string) {
    if (!state || !q || answered || !sessionId) return;
    const questionId = q.id;
    let next: SessionState | null = null;
    setSaveError(null);
    // A zárolás, a duplikáció elleni védelem és a feloldás (try/finally) a trackerben van – lásd SessionTracker.submit.
    const out = await tracker.submit(questionId, async () => {
      const timeMs = performance.now() - shownAt.current; // a válasz pillanatában, a hálózati várakozás nélkül
      const { data: { user }, error: ue } = await sb.auth.getUser();
      if (!mounted.current) return null;
      if (!user) {
        const net = !!ue && classifyError(ue) === "network";
        setSaveError(net ? { text: friendlyError(ue), authExpired: false } : { text: "A munkameneted lejárt. Jelentkezz be újra, a gyakorlásod nem mentődött.", authExpired: true });
        return null;
      }
      const n = submitAnswer(state, value, timeMs, resolveCountry(label));
      const a = n.answers[n.answers.length - 1];
      if (!a || a.questionId !== questionId) return null; // duplikáció – nincs új válasz
      next = n;
      return buildAttemptRow(sessionId, user.id, q, a, label);
    });
    if (!mounted.current) return;
    if (out.kind === "error") return setSaveError({ text: friendlyError(out.error, "A válasz beküldése"), authExpired: classifyError(out.error) === "auth" });
    if (out.kind !== "registered" || !next) return;
    setState(next); setPicked(value);
    await persist(questionId);
  }

  async function runFinish() {
    const sid = tracker.sessionId;
    setFinishStatus("saving");
    const out = await tracker.finish(sb);
    if (!mounted.current || tracker.sessionId !== sid) return;
    if (out.kind === "finished" || out.kind === "already") setFinishStatus("saved");
    else if (out.kind === "failed") { setFinishStatus("failed"); setSaveError({ text: out.error, authExpired: out.authExpired }); }
    else if (out.kind === "blocked") { setFinishStatus("failed"); setSaveError({ text: "Van még el nem mentett válasz, ezért a munkamenet nem zárható le.", authExpired: false }); }
    else setFinishStatus(tracker.finishState); // skipped: egy másik lezárási kísérlet már folyamatban van / nincs munkamenet
  }

  async function advance() {
    if (!state || !q || !canAdvance(tracker.statusOf(q.id))) return; // csak mentett válasz után lehet továbblépni
    const next = nextQuestion(state);
    if (next === state) return;
    setState(next); setPicked(null); setText(""); setSaveError(null); shownAt.current = performance.now();
    if (next.finished) await runFinish();
  }

  async function abort() {
    if (aborting) return;
    const guard = tracker.abortGuard();
    if (guard === "saving") return setLeaveMsg("Folyamatban van egy válasz mentése. Várd meg, amíg befejeződik, utána megszakíthatod a gyakorlást.");
    if (guard === "unsaved") return setLeaveMsg("Van el nem mentett válaszod. A gyakorlás megszakítása előtt próbáld újra a mentést, különben a válaszod elveszne.");
    setLeaveMsg(null);
    // Csak akkor zárjuk le a munkamenetet, ha volt benne válasz; a lezárás sikerét az adatbázis igazolja vissza.
    if (tracker.sessionId && state && state.answers.length > 0) {
      const sid = tracker.sessionId;
      setAborting(true);
      const out = await tracker.finish(sb);
      if (!mounted.current || tracker.sessionId !== sid) return;
      setAborting(false);
      if (out.kind === "failed") return setLeaveMsg(`${out.error} A gyakorlás nem zárult le, a válaszaid el vannak mentve. Próbáld újra a megszakítást.`);
      if (out.kind === "blocked" || out.kind === "skipped") return setLeaveMsg("A gyakorlás lezárása most nem lehetséges. Próbáld újra egy pillanat múlva.");
    }
    reset();
  }

  function newPractice() {
    if (finishStatus === "saving") return;
    if (finishStatus === "failed" && !window.confirm("A munkamenet lezárása nem sikerült. Ha most új gyakorlást kezdesz, a korábbi lezáratlan marad. Biztosan folytatod?")) return;
    reset();
  }

  if (state?.finished) {
    const savedIds = new Set(Object.entries(saveStatus).filter(([, v]) => v === "saved").map(([k]) => k));
    const r = summarizeSaved(state, savedIds);
    return (
      <div className="card max-w-xl space-y-3">
        <h2 className="text-xl font-semibold">Gyakorlás vége</h2>
        <p className="text-3xl font-semibold text-brand">{Math.round(r.accuracy * 100)}%</p>
        <p className="text-sm text-mute">{r.correct} helyes, {r.wrong} hibás válasz · átlagos válaszidő {(r.avgTimeMs / 1000).toFixed(1)} mp</p>
        {finishStatus === "saving" && <Notice><Loader2 size={14} className="mr-1 inline animate-spin" /> A munkamenet lezárása…</Notice>}
        {finishStatus === "saved" && <Notice kind="success">Az eredmények elmentve, megjelennek a statisztikákban.</Notice>}
        {finishStatus === "failed" && <Notice kind="error">{saveError?.text ?? "A munkamenet lezárása nem sikerült."} A válaszaid el vannak mentve.
          <div className="mt-2"><button className="btn" onClick={runFinish}>Újrapróbálás</button></div></Notice>}
        <div className="flex gap-2"><button className="btn btn-primary" onClick={newPractice} disabled={finishStatus === "saving"}>Új gyakorlás</button><Link href="/stats" className="btn">Statisztikák</Link></div>
      </div>
    );
  }

  if (state && q) {
    const isChoice = q.options.length > 0 && (q.type === "multiple_choice" || q.type === "image");
    const correctLabel = isChoice ? q.options.find((o) => o.is_correct)?.label : q.correct_text;
    const status = saveStatus[q.id];
    return (
      <div className="card max-w-2xl space-y-4">
        <div className="flex justify-between text-xs text-mute"><span>{state.index + 1} / {state.questions.length}</span><span>{typeLabels[q.type]}</span></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {q.image_url && <img src={q.image_url} alt={q.image_alt || "Kérdéshez tartozó kép"} className="max-h-80 w-full rounded-xl object-cover" />}
        <h2 className="text-lg font-semibold">{q.prompt}</h2>
        {isChoice && <div className="grid gap-2">{q.options.map((o) => (
          <button key={o.id} disabled={!!answered} onClick={() => answer(o.id, o.label)}
            className={`btn justify-start text-left ${answered && o.is_correct ? "border-ok" : ""} ${answered && picked === o.id && !o.is_correct ? "border-bad" : ""}`}>{o.label}</button>))}</div>}
        {q.type === "true_false" && <div className="flex gap-2">{["Igaz", "Hamis"].map((v) => (
          <button key={v} className="btn flex-1" disabled={!!answered} onClick={() => answer(v, v)}>{v}</button>))}</div>}
        {!isChoice && q.type !== "true_false" && (
          <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) answer(text, text); }} className="flex gap-2">
            <input className="input" value={text} onChange={(e) => setText(e.target.value)} disabled={!!answered} placeholder="Írd be a választ" autoFocus aria-label="Válasz" />
            <button className="btn btn-primary" disabled={!!answered}>Ellenőrzés</button>
          </form>)}
        {answered && (
          <div role="status" className="space-y-2 rounded-xl border border-line bg-bg p-4 text-sm">
            <p className={`flex items-center gap-2 font-medium ${answered.correct ? "text-ok" : "text-bad"}`}>
              {answered.correct ? <CheckCircle2 size={18} /> : <XCircle size={18} />}{answered.correct ? "Helyes!" : "Hibás."}</p>
            {!answered.correct && correctLabel && <p>Helyes válasz: <b>{correctLabel}</b></p>}
            {q.explanation && <p className="text-mute">{q.explanation}</p>}
            {status === "saving" && <p className="flex items-center gap-2 text-mute"><Loader2 size={14} className="animate-spin" /> Válasz mentése…</p>}
            {status === "saved" && <p className="text-xs text-ok">Elmentve.</p>}
            {status === "failed" && (
              <Notice kind="error">{saveError?.text ?? "A válasz mentése nem sikerült."} A válaszod nem került be a statisztikába.
                <div className="mt-2 flex flex-wrap gap-2">
                  {saveError?.authExpired ? <Link className="btn" href="/login">Bejelentkezés</Link> : <button className="btn" onClick={() => persist(q.id)}>Mentés újrapróbálása</button>}
                </div></Notice>)}
            <button className="btn btn-primary" onClick={advance} disabled={!canAdvance(status)}>{state.index + 1 >= state.questions.length ? "Eredmény" : "Következő kérdés"}</button>
          </div>)}
        {!answered && saveError && <Notice kind="error">{saveError.text} {saveError.authExpired && <Link className="underline" href="/login">Bejelentkezés</Link>}</Notice>}
        {leaveMsg && <Notice kind="error">{leaveMsg}</Notice>}
        <button className="text-xs text-mute underline" onClick={abort} disabled={aborting}>{aborting ? "Lezárás…" : "Gyakorlás megszakítása"}</button>
      </div>
    );
  }

  const list = filterCountries(countries, search, null).slice(0, 60);
  return (
    <div className="card max-w-3xl space-y-5">
      <div><span className="label">Mód</span><div className="flex flex-wrap gap-2">{(Object.keys(modeLabels) as Mode[]).map((m) => (
        <button key={m} className={`chip ${s.mode === m ? "chip-on" : ""}`} onClick={() => setS({ ...s, mode: m, countryIds: m === "single" ? s.countryIds.slice(0, 1) : s.countryIds })}>{modeLabels[m]}</button>))}</div></div>
      {s.mode !== "random" && <div><span className="label">{s.mode === "single" ? "Ország" : "Országok (legalább 2)"}</span>
        <input className="input mb-2" placeholder="Keresés…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Ország keresése" />
        {countries.length === 0 && <p className="text-sm text-mute">Még nincs ország az adatbázisban. Az admin felületen vehetők fel.</p>}
        <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">{list.map((c) => (
          <button key={c.id} className={`chip ${s.countryIds.includes(c.id) ? "chip-on" : ""}`}
            onClick={() => setS({ ...s, countryIds: s.countryIds.includes(c.id) ? toggle(s.countryIds, c.id) : maxCountries === 1 ? [c.id] : [...s.countryIds, c.id] })}>{c.name_hu}</button>))}</div></div>}
      <div><span className="label">Kategóriák (üres = mind)</span><div className="flex flex-wrap gap-2">{categories.map((c) => (
        <button key={c.id} className={`chip ${s.categoryIds.includes(c.id) ? "chip-on" : ""}`} onClick={() => setS({ ...s, categoryIds: toggle(s.categoryIds, c.id) })}>{c.name_hu}</button>))}</div></div>
      <div><span className="label">Kérdéstípusok (üres = mind)</span><div className="flex flex-wrap gap-2">{(Object.keys(typeLabels) as QuestionType[]).map((t) => (
        <button key={t} className={`chip ${s.types.includes(t) ? "chip-on" : ""}`} onClick={() => setS({ ...s, types: toggle(s.types, t) })}>{typeLabels[t]}</button>))}</div></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="diff">Nehézség</label>
          <select id="diff" className="input" value={s.difficulty ?? ""} onChange={(e) => setS({ ...s, difficulty: e.target.value ? Number(e.target.value) : null })}>
            <option value="">Mind</option><option value="1">Könnyű</option><option value="2">Közepes</option><option value="3">Nehéz</option></select></div>
        <div><label className="label" htmlFor="cnt">Kérdések száma</label>
          <input id="cnt" type="number" min={1} max={50} className="input" value={s.count} onChange={(e) => setS({ ...s, count: Math.min(50, Math.max(1, Number(e.target.value) || 1)) })} /></div>
      </div>
      <p className="text-sm text-mute">{available} megfelelő kérdés áll rendelkezésre.</p>
      {s.mode === "compare" && s.countryIds.length < 2 && <p className="text-sm text-mute">Az összehasonlításhoz válassz legalább két országot.</p>}
      {error && <Notice kind="error">{error}</Notice>}
      <button className="btn btn-primary" onClick={start} disabled={starting || (s.mode === "compare" && s.countryIds.length < 2)}>{starting ? "Indítás…" : "Gyakorlás indítása"}</button>
    </div>
  );
}
