"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorText } from "@/lib/client/api";

export function ReportActions({ id }: { id: string }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function act(action: string) {
    if (action === "archive_question" && !confirm("Biztosan archiválod a kérdést? Kikerül a gyakorlásból (visszaállítható).")) return;
    setBusy(true); setErr(null);
    try { await api(`/api/reports/${id}`, { body: { action } }); router.refresh(); } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  }
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        <button className="btn px-3 py-1 text-xs" disabled={busy} onClick={() => act("resolve")}>Megoldva</button>
        <button className="btn px-3 py-1 text-xs" disabled={busy} onClick={() => act("dismiss")}>Elutasítás</button>
        <button className="btn btn-danger px-3 py-1 text-xs" disabled={busy} onClick={() => act("archive_question")}>Kérdés archiválása</button>
      </div>
      {err && <p role="alert" className="text-xs text-bad">{err}</p>}
    </div>
  );
}
