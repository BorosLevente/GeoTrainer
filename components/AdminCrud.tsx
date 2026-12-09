"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { ZodTypeAny } from "zod";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { ImageUpload } from "./ImageUpload";
import { Notice } from "./Notice";

export type Opt = { value: string; label: string };
export type RelationName = "countries" | "categories" | "clues";
export interface Field {
  name: string; label: string; kind?: "text" | "number" | "textarea" | "bool" | "select" | "array" | "image";
  options?: Opt[]; relation?: RelationName; required?: boolean; upper?: boolean; hint?: string;
}
export interface TableCfg {
  key: string; title: string; table: string; fields: Field[]; listCols: string[]; schema?: ZodTypeAny;
  searchCols?: string[]; order?: string; filter?: { name: string; label: string; options: Opt[] };
  deleteWarning?: string; select?: string;
}

export function parseField(f: Field, raw: unknown): unknown {
  if (f.kind === "bool") return !!raw;
  if (raw === "" || raw === undefined || raw === null) return f.required && f.kind !== "select" ? "" : null;
  if (f.kind === "number") return Number(raw);
  if (f.kind === "array") return String(raw).split(",").map((x) => x.trim()).filter(Boolean);
  if (f.upper) return String(raw).trim().toUpperCase();
  return typeof raw === "string" ? raw.trim() : raw;
}
/** PostgREST `or`-szűrő biztonságos összeállítása (a vezérlőkarakterek eltávolításával). */
export const searchFilter = (cols: string[], q: string) => { const t = q.replace(/[,()%*\\]/g, " ").trim(); return t ? cols.map((c) => `${c}.ilike.%${t}%`).join(",") : ""; };

export function AdminCrud({ cfg, relations, onChanged }: { cfg: TableCfg; relations: Record<RelationName, Opt[]>; onChanged?: () => void }) {
  const sb = useMemo(() => createClient(), []);
  const [rows, setRows] = useState<Record<string, any>[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<Record<string, any>>({});
  const [editing, setEditing] = useState<Record<string, any> | null>(null);
  const [confirmRow, setConfirmRow] = useState<Record<string, any> | null>(null);
  const [q, setQ] = useState(""); const [flt, setFlt] = useState("");
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const optsOf = (f: Field): Opt[] => f.relation ? relations[f.relation] : f.options ?? [];
  const labelFor = (f: Field | undefined, v: any) => f?.kind === "bool" ? (v ? "Igen" : "Nem") : f && (f.relation || f.kind === "select") ? optsOf(f).find((o) => o.value === v)?.label ?? "–" : Array.isArray(v) ? v.join(", ") : String(v ?? "");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let query = sb.from(cfg.table).select(cfg.select ?? "*").limit(300);
      if (cfg.order) query = query.order(cfg.order);
      if (q && cfg.searchCols?.length) { const f = searchFilter(cfg.searchCols, q); if (f) query = query.or(f); }
      if (flt && cfg.filter) query = query.eq(cfg.filter.name, flt);
      const { data, error } = await query;
      if (error) setMsg({ kind: "error", text: friendlyError(error, "A lista betöltése") }); else setRows((data ?? []) as any);
    } catch (e) { setMsg({ kind: "error", text: friendlyError(e, "A lista betöltése") }); }
    finally { setLoading(false); }
  }, [sb, cfg, q, flt]);
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load, q]);

  async function save(e: React.FormEvent) {
    e.preventDefault(); if (saving) return; setMsg(null);
    const payload: Record<string, unknown> = {};
    cfg.fields.forEach((f) => { payload[f.name] = parseField(f, form[f.name]); });
    if (cfg.schema) { const r = cfg.schema.safeParse(payload); if (!r.success) return setMsg({ kind: "error", text: [...new Set(r.error.issues.map((i) => i.message))].join(" · ") }); }
    setSaving(true);
    try {
      const res = editing ? await sb.from(cfg.table).update(payload).eq("id", editing.id) : await sb.from(cfg.table).insert(payload);
      if (res.error) return setMsg({ kind: "error", text: friendlyError(res.error, "A mentés") });
      setForm({}); setEditing(null); setMsg({ kind: "success", text: "Mentve." }); await load(); onChanged?.();
    } catch (er) { setMsg({ kind: "error", text: friendlyError(er, "A mentés") }); }
    finally { setSaving(false); }
  }
  async function del(row: Record<string, any>) {
    setConfirmRow(null); setMsg(null);
    try {
      const { error } = await sb.from(cfg.table).delete().eq("id", row.id);
      if (error) return setMsg({ kind: "error", text: friendlyError(error, "A törlés") });
      setMsg({ kind: "success", text: "Törölve." }); await load(); onChanged?.();
    } catch (er) { setMsg({ kind: "error", text: friendlyError(er, "A törlés") }); }
  }
  function startEdit(r: Record<string, any>) {
    setMsg(null); setEditing(r); setConfirmRow(null);
    setForm({ ...r, ...Object.fromEntries(cfg.fields.filter((f) => f.kind === "array").map((f) => [f.name, (r[f.name] ?? []).join(", ")])) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const input = (f: Field) => {
    const id = `${cfg.key}-${f.name}`; const set = (v: unknown) => setForm({ ...form, [f.name]: v });
    if (f.kind === "textarea") return <textarea id={id} className="input min-h-20" value={form[f.name] ?? ""} onChange={(e) => set(e.target.value)} />;
    if (f.kind === "bool") return <input id={id} type="checkbox" checked={!!form[f.name]} onChange={(e) => set(e.target.checked)} />;
    if (f.kind === "image") return <ImageUpload id={id} value={form[f.name] ?? ""} onChange={set} alt={form.alt_text} />;
    if (f.kind === "select" || f.relation) return (
      <select id={id} className="input" value={form[f.name] ?? ""} onChange={(e) => set(e.target.value)}>
        <option value="">– válassz –</option>{optsOf(f).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>);
    return <input id={id} className="input" type={f.kind === "number" ? "number" : "text"} value={form[f.name] ?? ""} placeholder={f.kind === "array" ? "vesszővel elválasztva" : ""} maxLength={f.upper ? 2 : undefined} onChange={(e) => set(e.target.value)} />;
  };

  return (
    <div className="space-y-4">
      <form onSubmit={save} className="card grid gap-3 md:grid-cols-2" noValidate>
        <h3 className="font-semibold md:col-span-2">{editing ? "Szerkesztés" : "Új elem"}</h3>
        {cfg.fields.map((f) => (
          <div key={f.name} className={f.kind === "textarea" || f.kind === "image" ? "md:col-span-2" : ""}>
            <label className="label" htmlFor={`${cfg.key}-${f.name}`}>{f.label}{f.required ? " *" : ""}</label>{input(f)}{f.hint && <p className="mt-1 text-xs text-mute">{f.hint}</p>}
          </div>))}
        <div className="flex gap-2 md:col-span-2"><button className="btn btn-primary" disabled={saving}>{saving ? "Mentés…" : "Mentés"}</button>
          {editing && <button type="button" className="btn" onClick={() => { setEditing(null); setForm({}); setMsg(null); }}>Mégse</button>}</div>
        {msg && <div className="md:col-span-2"><Notice kind={msg.kind}>{msg.text}</Notice></div>}
      </form>
      <div className="flex flex-wrap gap-2">
        {cfg.searchCols && <input className="input max-w-sm" placeholder="Keresés…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Keresés" />}
        {cfg.filter && <select className="input max-w-[12rem]" value={flt} onChange={(e) => setFlt(e.target.value)} aria-label={cfg.filter.label}><option value="">{cfg.filter.label}: mind</option>{cfg.filter.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>}
      </div>
      {confirmRow && (
        <div role="alertdialog" aria-label="Törlés megerősítése" className="card space-y-2 border-bad/50">
          <p className="text-sm">Biztosan törlöd ezt: <b>{String(confirmRow[cfg.listCols[0]] ?? "az elemet")}</b>?</p>
          {cfg.deleteWarning && <p className="text-xs text-mute">{cfg.deleteWarning}</p>}
          <div className="flex gap-2"><button className="btn border-bad text-bad" onClick={() => del(confirmRow)}>Végleges törlés</button><button className="btn" onClick={() => setConfirmRow(null)}>Mégse</button></div>
        </div>)}
      <div className="card overflow-x-auto p-0"><table className="w-full text-left text-sm"><thead className="text-mute"><tr>{cfg.listCols.map((c) => <th key={c} className="p-3 font-medium">{cfg.fields.find((f) => f.name === c)?.label ?? c}</th>)}<th /></tr></thead>
        <tbody>
          {loading && <tr><td className="p-3 text-mute" colSpan={cfg.listCols.length + 1}>Betöltés…</td></tr>}
          {!loading && rows.map((r) => (<tr key={r.id} className="border-t border-line">{cfg.listCols.map((c) => <td key={c} className="max-w-xs truncate p-3">{labelFor(cfg.fields.find((f) => f.name === c), r[c])}</td>)}
            <td className="flex gap-1 p-2"><button className="btn px-2" aria-label="Szerkesztés" onClick={() => startEdit(r)}><Pencil size={14} /></button>
              <button className="btn px-2" aria-label="Törlés" onClick={() => setConfirmRow(r)}><Trash2 size={14} /></button></td></tr>))}
          {!loading && rows.length === 0 && <tr><td className="p-3 text-mute" colSpan={cfg.listCols.length + 1}>Nincs találat.</td></tr>}</tbody></table></div>
      {rows.length >= 300 && <p className="text-xs text-mute">Csak az első 300 találat látszik – használd a keresést.</p>}
    </div>);
}
