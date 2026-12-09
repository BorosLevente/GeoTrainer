"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { emptyQuestion, questionFromRow, toRpcPayload, validateQuestion, cleanAccepted, type QuestionInput, type QType } from "@/lib/questions";
import { searchFilter, type Opt } from "./AdminCrud";
import { ImageUpload } from "./ImageUpload";
import { Notice } from "./Notice";

const typeLabels: Record<QType, string> = { image: "Képes", multiple_choice: "Feleletválasztós", true_false: "Igaz-hamis", text: "Szöveges" };
const SELECT = "*, question_countries(country_id), question_options(*)";

export function QuestionEditor({ countries, categories }: { countries: { id: string; name_hu: string; iso2: string }[]; categories: Opt[] }) {
  const sb = useMemo(() => createClient(), []);
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(""); const [typeFlt, setTypeFlt] = useState("");
  const [f, setF] = useState<QuestionInput>(emptyQuestion());
  const [acceptedText, setAcceptedText] = useState("");
  const [imageUsesOptions, setImageUsesOptions] = useState(true);
  const [countryFilter, setCountryFilter] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState<any | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let query = sb.from("questions").select(SELECT).order("created_at", { ascending: false }).limit(200);
      const s = q ? searchFilter(["prompt"], q) : "";
      if (s) query = query.or(s);
      if (typeFlt) query = query.eq("type", typeFlt);
      const { data, error } = await query;
      if (error) setMsg({ kind: "error", text: friendlyError(error, "A kérdések betöltése") }); else setRows(data ?? []);
    } catch (e) { setMsg({ kind: "error", text: friendlyError(e, "A kérdések betöltése") }); }
    finally { setLoading(false); }
  }, [sb, q, typeFlt]);
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load, q]);

  const set = (patch: Partial<QuestionInput>) => setF((p) => ({ ...p, ...patch }));
  const cName = new Map(countries.map((c) => [c.id, c.name_hu]));
  const available = countries.filter((c) => !f.country_ids.includes(c.id) && (!countryFilter || `${c.name_hu} ${c.iso2}`.toLowerCase().includes(countryFilter.toLowerCase())));

  function startEdit(row: any) {
    const qi = questionFromRow(row);
    setF(qi); setAcceptedText(qi.accepted_answers.join("\n")); setImageUsesOptions(row.question_options?.length > 0 || row.type !== "image");
    setErrors([]); setMsg(null); setConfirmDel(null); window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function reset() { setF(emptyQuestion()); setAcceptedText(""); setImageUsesOptions(true); setErrors([]); }

  function buildInput(): QuestionInput {
    const accepted = cleanAccepted(acceptedText.split("\n"), f.correct_text);
    const input = { ...f, accepted_answers: accepted };
    if (f.type === "image" && !imageUsesOptions) input.options = [];
    return input;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); if (saving) return; setMsg(null);
    const v = validateQuestion(buildInput());
    if (!v.ok) return setErrors(v.errors);
    setErrors([]); setSaving(true);
    try {
      // Egyetlen RPC-hívás = egy adatbázis-tranzakció: kérdés + opciók + országok együtt mentődnek, vagy egyik sem.
      const { error } = await sb.rpc("admin_save_question", { p: toRpcPayload(v.value) });
      if (error) return setMsg({ kind: "error", text: friendlyError(error, "A kérdés mentése") });
      setMsg({ kind: "success", text: f.id ? "A kérdés frissítve." : "A kérdés elmentve." }); reset(); await load();
    } catch (er) { setMsg({ kind: "error", text: friendlyError(er, "A kérdés mentése") }); }
    finally { setSaving(false); }
  }

  async function del(row: any) {
    setConfirmDel(null); setMsg(null);
    try {
      const { error } = await sb.from("questions").delete().eq("id", row.id);
      if (error) return setMsg({ kind: "error", text: friendlyError(error, "A törlés") });
      setMsg({ kind: "success", text: "Kérdés törölve." }); if (f.id === row.id) reset(); await load();
    } catch (er) { setMsg({ kind: "error", text: friendlyError(er, "A törlés") }); }
  }

  const showOptions = f.type === "multiple_choice" || (f.type === "image" && imageUsesOptions);
  const setOpt = (i: number, patch: Partial<{ label: string; is_correct: boolean }>) => set({ options: f.options.map((o, j) => (j === i ? { ...o, ...patch } : o)) });
  const markCorrect = (i: number) => set({ options: f.options.map((o, j) => ({ ...o, is_correct: j === i })) });

  return (
    <div className="space-y-4">
      <form onSubmit={save} className="card space-y-4" noValidate>
        <div className="flex items-center justify-between"><h3 className="font-semibold">{f.id ? "Kérdés szerkesztése" : "Új kérdés"}</h3>{f.id && <button type="button" className="btn" onClick={() => { reset(); setMsg(null); }}>Mégse</button>}</div>

        <div className="grid gap-3 md:grid-cols-3">
          <div><label className="label" htmlFor="qe-type">Kérdés típusa *</label>
            <select id="qe-type" className="input" value={f.type} onChange={(e) => set({ type: e.target.value as QType, correct_text: "" })}>{(Object.keys(typeLabels) as QType[]).map((t) => <option key={t} value={t}>{typeLabels[t]}</option>)}</select></div>
          <div><label className="label" htmlFor="qe-cat">Kategória</label>
            <select id="qe-cat" className="input" value={f.category_id ?? ""} onChange={(e) => set({ category_id: e.target.value || null })}><option value="">– nincs –</option>{categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
          <div><label className="label" htmlFor="qe-diff">Nehézség *</label>
            <select id="qe-diff" className="input" value={f.difficulty} onChange={(e) => set({ difficulty: Number(e.target.value) })}><option value={1}>1 – Könnyű</option><option value={2}>2 – Közepes</option><option value={3}>3 – Nehéz</option></select></div>
        </div>

        <div><label className="label" htmlFor="qe-prompt">Kérdés szövege *</label><textarea id="qe-prompt" className="input min-h-20" value={f.prompt} onChange={(e) => set({ prompt: e.target.value })} /></div>

        <div><span className="label">Kapcsolódó országok * (egy vagy több)</span>
          <div className="mb-2 flex flex-wrap gap-2">{f.country_ids.length === 0 && <span className="text-xs text-mute">Még nincs ország kiválasztva.</span>}
            {f.country_ids.map((id) => <span key={id} className="chip chip-on inline-flex items-center gap-1">{cName.get(id) ?? "Ismeretlen ország"}<button type="button" aria-label="Ország eltávolítása" onClick={() => set({ country_ids: f.country_ids.filter((x) => x !== id) })}><X size={12} /></button></span>)}</div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input className="input" placeholder="Szűrés névre…" value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} aria-label="Országok szűrése" />
            <select className="input" value="" onChange={(e) => { if (e.target.value) set({ country_ids: [...f.country_ids, e.target.value] }); }} aria-label="Ország hozzáadása">
              <option value="">+ Ország hozzáadása…</option>{available.slice(0, 250).map((c) => <option key={c.id} value={c.id}>{c.name_hu} ({c.iso2})</option>)}</select></div>
          {countries.length === 0 && <p className="mt-1 text-xs text-mute">Előbb vegyél fel országokat az „Országok” fülön.</p>}</div>

        {f.type === "image" && <div><span className="label">Kép *</span><ImageUpload value={f.image_url} onChange={(url) => set({ image_url: url })} alt={f.image_alt} />
          <div className="mt-2 grid gap-3 md:grid-cols-2">
            <div><label className="label" htmlFor="qe-alt">Alternatív szöveg *</label><input id="qe-alt" className="input" value={f.image_alt} onChange={(e) => set({ image_alt: e.target.value })} /></div>
            <div><label className="label" htmlFor="qe-attr">Kép szerzői jelölése / forrása</label><input id="qe-attr" className="input" value={f.image_attribution} onChange={(e) => set({ image_attribution: e.target.value })} /></div></div>
          <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={imageUsesOptions} onChange={(e) => setImageUsesOptions(e.target.checked)} /> Válaszlehetőségekkel (egyébként szöveges válasz)</label></div>}

        {showOptions && <div><span className="label">Válaszlehetőségek * (jelöld ki a helyeset)</span>
          <div className="space-y-2">{f.options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="radio" name="correct" checked={o.is_correct} onChange={() => markCorrect(i)} aria-label={`A ${i + 1}. válasz helyes`} />
              <input className="input" value={o.label} placeholder={`${i + 1}. válasz`} onChange={(e) => setOpt(i, { label: e.target.value })} aria-label={`${i + 1}. válaszlehetőség`} />
              <button type="button" className="btn px-2" disabled={f.options.length <= 2} aria-label="Válaszlehetőség törlése" onClick={() => { const rest = f.options.filter((_, j) => j !== i); set({ options: o.is_correct && rest.length ? rest.map((r, j) => ({ ...r, is_correct: j === 0 })) : rest }); }}><Trash2 size={14} /></button>
            </div>))}</div>
          <button type="button" className="btn mt-2" onClick={() => set({ options: [...f.options, { label: "", is_correct: false }] })}><Plus size={14} /> Válaszlehetőség</button></div>}

        {f.type === "true_false" && <fieldset><legend className="label">Az állítás helyes értéke *</legend>
          <div className="flex gap-4 text-sm">{["igaz", "hamis"].map((v) => <label key={v} className="flex items-center gap-2"><input type="radio" name="tf" checked={f.correct_text.toLowerCase() === v} onChange={() => set({ correct_text: v })} /> {v === "igaz" ? "Igaz" : "Hamis"}</label>)}</div></fieldset>}

        {(f.type === "text" || (f.type === "image" && !imageUsesOptions)) && <div className="grid gap-3 md:grid-cols-2">
          <div><label className="label" htmlFor="qe-correct">Helyes válasz *</label><input id="qe-correct" className="input" value={f.correct_text} onChange={(e) => set({ correct_text: e.target.value })} /></div>
          <div><label className="label" htmlFor="qe-acc">További elfogadott válaszok (soronként egy)</label><textarea id="qe-acc" className="input min-h-20" value={acceptedText} onChange={(e) => setAcceptedText(e.target.value)} />
            <p className="mt-1 text-xs text-mute">A kis/nagybetű, ékezet és írásjel nem számít.</p></div></div>}

        <div><label className="label" htmlFor="qe-exp">Magyarázat</label><textarea id="qe-exp" className="input min-h-16" value={f.explanation} onChange={(e) => set({ explanation: e.target.value })} /></div>
        <div className="grid gap-3 md:grid-cols-2">
          <div><label className="label" htmlFor="qe-src">Forrás URL</label><input id="qe-src" className="input" value={f.source_url} onChange={(e) => set({ source_url: e.target.value })} /></div>
          <div><label className="label" htmlFor="qe-lic">Licenc</label><input id="qe-lic" className="input" value={f.license} onChange={(e) => set({ license: e.target.value })} /></div></div>

        {errors.length > 0 && <Notice kind="error"><ul className="list-disc pl-4">{errors.map((er) => <li key={er}>{er}</li>)}</ul></Notice>}
        {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
        <button className="btn btn-primary" disabled={saving}>{saving ? "Mentés…" : f.id ? "Módosítások mentése" : "Kérdés mentése"}</button>
      </form>

      {confirmDel && <div role="alertdialog" aria-label="Törlés megerősítése" className="card space-y-2 border-bad/50">
        <p className="text-sm">Biztosan törlöd ezt a kérdést? <b className="break-words">{confirmDel.prompt}</b></p>
        <p className="text-xs text-mute">A kérdéshez tartozó, a felhasználók által már elmentett válaszok is törlődnek a statisztikáikból.</p>
        <div className="flex gap-2"><button className="btn border-bad text-bad" onClick={() => del(confirmDel)}>Végleges törlés</button><button className="btn" onClick={() => setConfirmDel(null)}>Mégse</button></div></div>}

      <div className="flex flex-wrap gap-2">
        <input className="input max-w-sm" placeholder="Keresés a kérdésekben…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Keresés" />
        <select className="input max-w-[12rem]" value={typeFlt} onChange={(e) => setTypeFlt(e.target.value)} aria-label="Típus szűrő"><option value="">Típus: mind</option>{(Object.keys(typeLabels) as QType[]).map((t) => <option key={t} value={t}>{typeLabels[t]}</option>)}</select></div>
      <div className="card overflow-x-auto p-0"><table className="w-full text-left text-sm"><thead className="text-mute"><tr><th className="p-3 font-medium">Kérdés</th><th className="p-3 font-medium">Típus</th><th className="p-3 font-medium">Országok</th><th /></tr></thead>
        <tbody>
          {loading && <tr><td className="p-3 text-mute" colSpan={4}>Betöltés…</td></tr>}
          {!loading && rows.map((r) => (<tr key={r.id} className="border-t border-line"><td className="max-w-xs truncate p-3">{r.prompt}</td><td className="p-3">{typeLabels[r.type as QType]}</td>
            <td className="max-w-[14rem] truncate p-3">{(r.question_countries ?? []).map((x: any) => cName.get(x.country_id) ?? "?").join(", ") || "–"}</td>
            <td className="flex gap-1 p-2"><button className="btn px-2" aria-label="Szerkesztés" onClick={() => startEdit(r)}><Pencil size={14} /></button><button className="btn px-2" aria-label="Törlés" onClick={() => setConfirmDel(r)}><Trash2 size={14} /></button></td></tr>))}
          {!loading && rows.length === 0 && <tr><td className="p-3 text-mute" colSpan={4}>Még nincs kérdés.</td></tr>}</tbody></table></div>
    </div>);
}
