"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Notice } from "@/components/ui";
import { api, errorText } from "@/lib/client/api";
import { MODE_INFO } from "@/lib/practice/modes";

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async (fn: () => Promise<unknown>, ok?: string, after?: (r: unknown) => void) => {
    setBusy(true); setMsg(null);
    try { const r = await fn(); if (ok) setMsg({ ok: true, text: ok }); after?.(r); router.refresh(); } catch (e) { setMsg({ ok: false, text: errorText(e) }); }
    setBusy(false);
  };
  return { busy, msg, run, router };
}

export function CreateClassForm() {
  const { busy, msg, run } = useAction();
  const [name, setName] = useState("");
  return (
    <form className="card space-y-3" onSubmit={(e) => { e.preventDefault(); void run(() => api("/api/classes", { body: { name } }), "Osztály létrehozva.", () => setName("")); }}>
      <label className="label" htmlFor="cn">Új osztály neve</label>
      <div className="flex gap-2"><input id="cn" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Pl. 9.B földrajz" /><button className="btn btn-primary" disabled={busy || !name.trim()}>Létrehozás</button></div>
      {msg && <Notice kind={msg.ok ? "success" : "error"}>{msg.text}</Notice>}
    </form>
  );
}

export function JoinClassForm() {
  const { busy, msg, run } = useAction();
  const [code, setCode] = useState("");
  return (
    <form className="card space-y-3" onSubmit={(e) => { e.preventDefault(); void run(() => api<{ name: string }>("/api/classes/join", { body: { code } }), "Sikeresen csatlakoztál.", () => setCode("")); }}>
      <label className="label" htmlFor="jc">Csatlakozás meghívókóddal</label>
      <div className="flex gap-2"><input id="jc" className="input font-mono uppercase" value={code} onChange={(e) => setCode(e.target.value)} maxLength={20} placeholder="ABCD1234" autoComplete="off" /><button className="btn btn-primary" disabled={busy || code.trim().length < 4}>Csatlakozás</button></div>
      <p className="text-xs text-mute">A tanár csak a kiosztott feladatokra adott eredményeidet látja, az egyéb gyakorlásodat nem.</p>
      {msg && <Notice kind={msg.ok ? "success" : "error"}>{msg.text}</Notice>}
    </form>
  );
}

export function AssignmentForm({ classId, countries, categories }: { classId: string; countries: { id: string; name: string }[]; categories: { id: string; name: string }[] }) {
  const { busy, msg, run } = useAction();
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState("clue");
  const [count, setCount] = useState(10);
  const [countryIds, setCountryIds] = useState<string[]>([]);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [due, setDue] = useState("");
  const modes = MODE_INFO.filter((m) => !m.needsMaps && m.key !== "mistakes");
  const toggle = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  return (
    <form className="card space-y-3" onSubmit={(e) => {
      e.preventDefault();
      void run(() => api(`/api/classes/${classId}/assignments`, { body: { title, dueAt: due ? new Date(due).toISOString() : null, settings: { mode, count, countryIds, categoryIds, feedback: "immediate", timeLimitS: mode === "lightning" ? 10 : null } } }), "Feladat kiosztva.", () => setTitle(""));
    }}>
      <h3 className="font-semibold">Új feladat</h3>
      <div className="grid gap-3 md:grid-cols-2">
        <div><label className="label" htmlFor="at">Cím</label><input id="at" className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} /></div>
        <div><label className="label" htmlFor="am">Mód</label><select id="am" className="input" value={mode} onChange={(e) => setMode(e.target.value)}>{modes.map((m) => <option key={m.key} value={m.key}>{m.title}</option>)}</select></div>
        <div><label className="label" htmlFor="ac">Kérdések száma</label><input id="ac" type="number" min={3} max={30} className="input" value={count} onChange={(e) => setCount(Number(e.target.value))} /></div>
        <div><label className="label" htmlFor="ad">Határidő (opcionális)</label><input id="ad" type="datetime-local" className="input" value={due} onChange={(e) => setDue(e.target.value)} /></div>
      </div>
      <details><summary className="cursor-pointer text-sm text-mute">Országok és kategóriák szűkítése ({countryIds.length + categoryIds.length})</summary>
        <div className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">{countries.map((c) => <button type="button" key={c.id} className={`chip ${countryIds.includes(c.id) ? "chip-on" : ""}`} onClick={() => setCountryIds(toggle(countryIds, c.id))}>{c.name}</button>)}</div>
        <div className="mt-2 flex flex-wrap gap-1.5">{categories.map((c) => <button type="button" key={c.id} className={`chip ${categoryIds.includes(c.id) ? "chip-on" : ""}`} onClick={() => setCategoryIds(toggle(categoryIds, c.id))}>{c.name}</button>)}</div>
      </details>
      {mode === "compare" && countryIds.length < 2 && <p className="text-xs text-amber-300">Összehasonlításhoz válassz legalább két országot.</p>}
      {msg && <Notice kind={msg.ok ? "success" : "error"}>{msg.text}</Notice>}
      <button className="btn btn-primary" disabled={busy || !title.trim() || (mode === "compare" && countryIds.length < 2)}>Kiosztás</button>
    </form>
  );
}

export function ClassAdminActions({ classId, archived }: { classId: string; archived: boolean }) {
  const { busy, msg, run, router } = useAction();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <a className="btn" href={`/api/classes/${classId}/export`}>CSV-export</a>
        <button className="btn" disabled={busy} onClick={() => run(() => api(`/api/classes/${classId}`, { method: "PATCH", body: { regenerateCode: true } }), "Új meghívókód generálva.")}>Új meghívókód</button>
        <button className="btn" disabled={busy} onClick={() => run(() => api(`/api/classes/${classId}`, { method: "PATCH", body: { is_archived: !archived } }))}>{archived ? "Aktiválás" : "Archiválás"}</button>
        <button className="btn btn-danger" disabled={busy} onClick={() => { if (confirm("Biztosan törlöd az osztályt? A feladatok és tagságok is törlődnek; a diákok saját gyakorlási adatai megmaradnak.")) void run(() => api(`/api/classes/${classId}`, { method: "DELETE" }), undefined, () => router.push("/classes")); }}>Törlés</button>
      </div>
      {msg && <Notice kind={msg.ok ? "success" : "error"}>{msg.text}</Notice>}
    </div>
  );
}

export function SmallAction({ url, method = "POST", label, confirmText, danger, redirectTo }: { url: string; method?: string; label: string; confirmText?: string; danger?: boolean; redirectTo?: string }) {
  const { busy, msg, run, router } = useAction();
  return (
    <span className="inline-flex flex-col items-end">
      <button className={`btn px-3 py-1 text-xs ${danger ? "btn-danger" : ""}`} disabled={busy} onClick={() => { if (!confirmText || confirm(confirmText)) void run(() => api(url, { method, body: method === "DELETE" ? undefined : {} }), undefined, () => redirectTo && router.push(redirectTo)); }}>{label}</button>
      {msg && !msg.ok && <span role="alert" className="text-xs text-bad">{msg.text}</span>}
    </span>
  );
}

export function StartAssignment({ assignmentId }: { assignmentId: string }) {
  const { busy, msg, run, router } = useAction();
  return (
    <span className="inline-flex flex-col items-end">
      <button className="btn btn-primary px-3 py-1 text-xs" disabled={busy} onClick={() => run(() => api<{ sessionId: string }>(`/api/practice/assignment/${assignmentId}`, { body: {} }), undefined, (r) => router.push(`/practice/${(r as { sessionId: string }).sessionId}`))}>Indítás</button>
      {msg && !msg.ok && <span role="alert" className="max-w-xs text-right text-xs text-bad">{msg.text}</span>}
    </span>
  );
}
