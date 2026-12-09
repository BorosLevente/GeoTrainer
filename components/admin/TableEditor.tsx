"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Notice } from "@/components/ui";
import { api, errorText } from "@/lib/client/api";
import { TABLE_FIELDS, type Field } from "./fields";

type Row = Record<string, unknown> & { id: string };
type Refs = Record<"countries" | "categories" | "clues", { id: string; label: string }[]>;

export function TableEditor({ table, rows, refs }: { table: string; rows: Row[]; refs: Refs }) {
  const router = useRouter();
  const cfg = TABLE_FIELDS[table];
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const refLabel = (f: Field, v: unknown) => refs[f.ref!]?.find((r) => r.id === v)?.label ?? "?";
  const cell = (f: Field, v: unknown) => (f.kind === "ref" ? refLabel(f, v) : f.kind === "select" ? f.options?.find((o) => o.v === v)?.label ?? String(v ?? "") : String(v ?? ""));
  const shown = useMemo(() => rows.filter((r) => !q || cfg.fields.some((f) => cell(f, r[f.key]).toLowerCase().includes(q.toLowerCase()))).slice(0, 300),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, q]);

  async function remove(r: Row) {
    if (!confirm("Biztosan törlöd? A kapcsolódó elemek (pl. egy ország kérdés-kapcsolatai, régiói) is törlődhetnek. A művelet nem vonható vissza.")) return;
    try { await api(`/api/admin/crud/${table}/${r.id}`, { method: "DELETE" }); setMsg({ ok: true, text: "Törölve." }); router.refresh(); }
    catch (e) { setMsg({ ok: false, text: errorText(e) }); }
  }
  const listFields = cfg.fields.filter((f) => f.list);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input className="input max-w-xs" placeholder="Szűrés…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Szűrés" />
        <button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={16} aria-hidden /> Új elem</button>
      </div>
      {msg && <Notice kind={msg.ok ? "success" : "error"}>{msg.text}</Notice>}
      {editing && <EditForm table={table} row={editing === "new" ? null : editing} refs={refs} onDone={(ok) => { setEditing(null); if (ok) { setMsg({ ok: true, text: "Mentve." }); router.refresh(); } }} />}
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead><tr>{listFields.map((f) => <th key={f.key}>{f.label}</th>)}<th className="w-24" /></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                {listFields.map((f) => <td key={f.key} className="max-w-xs truncate">{cell(f, r[f.key])}</td>)}
                <td className="whitespace-nowrap text-right">
                  {cfg.editable && <button className="btn btn-ghost p-1.5" aria-label="Szerkesztés" onClick={() => setEditing(r)}><Pencil size={15} /></button>}
                  <button className="btn btn-ghost p-1.5 text-bad" aria-label="Törlés" onClick={() => remove(r)}><Trash2 size={15} /></button>
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={listFields.length + 1} className="text-center text-mute">Nincs elem.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-mute">{rows.length} elem{rows.length > 300 ? " (az első 300 látszik; szűrj a kereséssel)" : ""}</p>
    </div>
  );
}

function EditForm({ table, row, refs, onDone }: { table: string; row: Row | null; refs: Refs; onDone: (ok: boolean) => void }) {
  const cfg = TABLE_FIELDS[table];
  const [v, setV] = useState<Record<string, unknown>>(() => Object.fromEntries(cfg.fields.map((f) => [f.key, row?.[f.key] ?? (f.kind === "differences" ? [] : f.kind === "number" ? 1 : f.kind === "select" ? f.options?.[0]?.v : "")])));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      await api(row ? `/api/admin/crud/${table}/${row.id}` : `/api/admin/crud/${table}`, { method: row ? "PUT" : "POST", body: v });
      onDone(true);
    } catch (e2) { setErr(errorText(e2)); setBusy(false); }
  }
  const diffs = (v.differences as { topic: string; a: string; b: string }[]) ?? [];
  return (
    <form onSubmit={save} className="card grid gap-3 md:grid-cols-2" aria-label={row ? "Elem szerkesztése" : "Új elem"}>
      {cfg.fields.map((f) => {
        const id = `f-${f.key}`;
        const common = { id, className: "input", value: String(v[f.key] ?? ""), onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV((p) => ({ ...p, [f.key]: f.kind === "number" ? Number(e.target.value) : e.target.value })) };
        if (f.kind === "differences") return (
          <div key={f.key} className="space-y-2 md:col-span-2">
            <span className="label">{f.label}</span>
            {diffs.map((d, i) => (
              <div key={i} className="grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
                {(["topic", "a", "b"] as const).map((k) => <input key={k} className="input" placeholder={{ topic: "Jellemző", a: "A ország", b: "B ország" }[k]} value={d[k]} aria-label={`${i + 1}. ${k}`}
                  onChange={(e) => setV((p) => ({ ...p, differences: diffs.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)) }))} />)}
                <button type="button" className="btn btn-ghost p-2" aria-label="Sor törlése" onClick={() => setV((p) => ({ ...p, differences: diffs.filter((_, j) => j !== i) }))}><Trash2 size={15} /></button>
              </div>
            ))}
            <button type="button" className="btn" onClick={() => setV((p) => ({ ...p, differences: [...diffs, { topic: "", a: "", b: "" }] }))}><Plus size={15} /> Különbség</button>
          </div>
        );
        return (
          <div key={f.key} className={f.kind === "textarea" ? "md:col-span-2" : ""}>
            <label className="label" htmlFor={id}>{f.label}{f.required ? " *" : ""}</label>
            {f.kind === "textarea" ? <textarea {...common} rows={3} />
              : f.kind === "select" ? <select {...common}>{f.options!.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}</select>
              : f.kind === "ref" ? <select {...common}><option value="">Válassz…</option>{refs[f.ref!].map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              : <input {...common} type={f.kind === "number" ? "number" : f.kind === "url" ? "url" : "text"} />}
          </div>
        );
      })}
      {err && <div className="md:col-span-2"><Notice kind="error">{err}</Notice></div>}
      <div className="flex gap-2 md:col-span-2"><button className="btn btn-primary" disabled={busy}>Mentés</button><button type="button" className="btn" onClick={() => onDone(false)}>Mégse</button></div>
    </form>
  );
}
