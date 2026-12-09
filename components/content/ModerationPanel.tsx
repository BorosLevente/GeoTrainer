"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Notice } from "@/components/ui";
import { api, errorText } from "@/lib/client/api";

interface Props { id: string; status: string; ownSubmission: boolean; hasStreetView: boolean; panoId: string | null; checklist: readonly { key: string; label: string }[] }

export function ModerationPanel({ id, status, ownSubmission, hasStreetView, panoId, checklist }: Props) {
  const router = useRouter();
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function act(action: string) {
    setBusy(true); setMsg(null);
    try { const r = await api<{ status: string }>(`/api/questions/${id}/transition`, { body: { action, note: note || undefined, checklist: checks } }); setMsg({ ok: true, text: `Új állapot: ${r.status}` }); router.refresh(); }
    catch (e) { setMsg({ ok: false, text: errorText(e) }); }
    setBusy(false);
  }
  async function verify() {
    setBusy(true); setMsg(null);
    try {
      const r = await api<{ status: string; message?: string; panoId?: string }>(`/api/questions/${id}/verify-streetview`, { body: {} });
      setMsg(r.status === "OK" ? { ok: true, text: `Lefedettség megerősítve (panoráma: ${r.panoId}).` } : { ok: false, text: r.message ?? `Eredmény: ${r.status}` });
      router.refresh();
    } catch (e) { setMsg({ ok: false, text: errorText(e) }); }
    setBusy(false);
  }
  const allChecked = checklist.every((c) => checks[c.key]);
  return (
    <aside className="card space-y-4">
      <h2 className="font-semibold">Moderálás</h2>
      {ownSubmission && <Notice kind="info">Ezt a kérdést te küldted be – saját beküldést nem hagyhatsz jóvá.</Notice>}
      {status === "pending_review" && (
        <>
          <fieldset className="space-y-2 text-sm"><legend className="label">Jóváhagyási ellenőrzőlista</legend>
            {checklist.map((c) => <label key={c.key} className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={!!checks[c.key]} onChange={(e) => setChecks((p) => ({ ...p, [c.key]: e.target.checked }))} />{c.label}</label>)}
          </fieldset>
          <div><label className="label" htmlFor="note">Megjegyzés a beküldőnek (elutasításnál kötelező)</label><textarea id="note" className="input" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" disabled={busy || !allChecked || ownSubmission} onClick={() => act("approve")}>Jóváhagyás</button>
            <button className="btn btn-danger" disabled={busy || ownSubmission} onClick={() => act("reject")}>Elutasítás</button>
          </div>
        </>
      )}
      {status === "approved" && <button className="btn btn-danger" disabled={busy} onClick={() => act("archive")}>Archiválás (kivonás a gyakorlásból)</button>}
      {status === "archived" && <button className="btn" disabled={busy} onClick={() => act("restore")}>Visszaállítás moderálásra</button>}
      {hasStreetView && (
        <div className="border-t border-line pt-3 text-sm">
          <p className="mb-2">Street View: {panoId ? <span className="text-ok">ellenőrizve ({panoId})</span> : <span className="text-amber-300">nincs ellenőrizve</span>}</p>
          <button className="btn" disabled={busy} onClick={verify}>Lefedettség ellenőrzése</button>
        </div>
      )}
      <Link href={`/submit/${id}`} className="btn w-full">Szerkesztés</Link>
      {msg && <Notice kind={msg.ok ? "success" : "error"}>{msg.text}</Notice>}
    </aside>
  );
}
