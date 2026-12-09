"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorText } from "@/lib/client/api";

export function SubmissionActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function act(action: string) {
    setBusy(true); setErr(null);
    try { await api(`/api/questions/${id}/transition`, { body: { action } }); router.refresh(); } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  }
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        {(status === "draft" || status === "rejected") && <><a className="btn px-3 py-1 text-xs" href={`/submit/${id}`}>Szerkesztés</a><button className="btn btn-primary px-3 py-1 text-xs" disabled={busy} onClick={() => act("submit")}>Beküldés</button></>}
        {status === "pending_review" && <button className="btn px-3 py-1 text-xs" disabled={busy} onClick={() => act("withdraw")}>Visszavonás</button>}
      </div>
      {err && <p role="alert" className="max-w-xs text-right text-xs text-bad">{err}</p>}
    </div>
  );
}
