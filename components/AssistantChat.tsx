"use client";
import Link from "next/link";
import { useState } from "react";
import { Bot, BookCheck, Send, Sparkles } from "lucide-react";
import { Badge, Notice } from "@/components/ui";
import { api, errorText } from "@/lib/client/api";
import { recommendationHref } from "@/lib/engine/recommendations";
import type { AssistantResult } from "@/lib/server/ai/assistant";

const EXAMPLES = ["Miben különbözik Szlovákia és Szlovénia?", "Melyik ország rendszámjele a CH?", "Hogyan ismerem fel a román rendszámot?", "Mit gyakoroljak ma?"];

export function AssistantChat({ aiReady }: { aiReady: boolean }) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<(AssistantResult & { question: string }) | null>(null);
  async function ask(question: string) {
    setBusy(true); setErr(null);
    try { setRes({ ...(await api<AssistantResult>("/api/assistant", { body: { question } })), question }); } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  }
  return (
    <div className="space-y-5">
      {!aiReady && <Notice kind="info">AI-mód nincs bekapcsolva: az asszisztens az ellenőrzött tudásbázisban keres, és szabályalapú tanulási tervet ad. (Bekapcsolás: ANTHROPIC_API_KEY + admin beállítás.)</Notice>}
      <form className="card flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 3) void ask(q.trim()); }}>
        <label htmlFor="aq" className="sr-only">Kérdés</label>
        <input id="aq" className="input" value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder="Kérdezz egy országról, nyomról vagy arról, mit gyakorolj…" />
        <button className="btn btn-primary" disabled={busy || q.trim().length < 3}><Send size={16} aria-hidden /> {busy ? "…" : "Kérdés"}</button>
      </form>
      <div className="flex flex-wrap gap-2">{EXAMPLES.map((x) => <button key={x} className="chip" onClick={() => { setQ(x); void ask(x); }} disabled={busy}>{x}</button>)}</div>
      {err && <Notice kind="error">{err}</Notice>}
      {res && (
        <div className="space-y-4" aria-live="polite">
          {res.notice && <Notice kind="info">{res.notice}</Notice>}
          {res.answer && (
            <section className="card border-l-4 border-l-brand">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Bot size={16} aria-hidden /> Modell által írt magyarázat <Badge tone="warn">AI-generált – a számok a lenti forrásolt tényekre utalnak</Badge></p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{res.answer}</p>
              <p className="mt-2 text-xs text-mute">Modell: {res.model}. Ha ellentmondást látsz a forrásolt tényekkel, a tény a mérvadó.</p>
            </section>
          )}
          <section className="card">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><BookCheck size={16} aria-hidden /> Forrásolt tények az ellenőrzött tudásbázisból</p>
            {res.facts.length ? <ol className="space-y-3">{res.facts.map((f) => (
              <li key={f.n} className="text-sm">
                <p><span className="mr-1 font-mono text-brand">[{f.n}]</span><span className="font-medium">{f.title}</span> <Badge>{f.kind}</Badge> {f.certainty === "fact" ? <Badge tone="ok">tény</Badge> : <Badge tone="warn">jellemző jel</Badge>}</p>
                <p className="mt-1 text-mute">{f.text}</p>
                {f.sources.length > 0 && <p className="mt-1 text-xs">{f.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="mr-2 break-all text-brand hover:underline">{s.title ?? s.url}</a>)}</p>}
              </li>
            ))}</ol> : <p className="text-sm text-mute">Nincs a kérdéshez illő ellenőrzött tartalom.</p>}
          </section>
          <section className="card">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><Sparkles size={16} aria-hidden /> Szabályalapú tanulási terv (a statisztikáid alapján)</p>
            <ul className="space-y-2">{res.plan.map((p) => <li key={p.key} className="flex items-start justify-between gap-3 text-sm"><span><span className="font-medium">{p.title}</span><span className="block text-mute">{p.reason}</span></span><Link href={recommendationHref(p)} className="btn shrink-0 px-3 py-1 text-xs">Indítás</Link></li>)}</ul>
          </section>
        </div>
      )}
    </div>
  );
}
