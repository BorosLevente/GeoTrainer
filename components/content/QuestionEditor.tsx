"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Plus, Send, Trash2 } from "lucide-react";
import { Badge, Notice } from "@/components/ui";
import { api, errorText } from "@/lib/client/api";

export interface EditorQuestion {
  id?: string; type: string; prompt: string; category_id: string; difficulty: number; certainty: "fact" | "indicator"; country_ids: string[]; region_id: string | null;
  options: { label: string; is_correct: boolean; explanation: string | null }[]; correct_text: string | null; accepted_answers: string[]; explanation: string;
  sources: { url: string; title?: string }[]; image_url: string | null; image_alt: string; media_license: string | null;
  streetview: { lat: number; lng: number; heading?: number; pitch?: number; pano_id?: string } | null; tags: string[]; license_grant: boolean; status?: string;
}
interface Props {
  initial?: EditorQuestion; countries: { id: string; name: string; iso2: string }[]; categories: { id: string; name: string }[];
  regions: { id: string; name: string; country_id: string }[]; isModerator: boolean; submissionsEnabled: boolean;
}
type Dup = { id: string; prompt: string; similarity: number; level: "duplicate" | "similar" };

const TYPES = [
  { v: "country", label: "Ország (melyik ország?)" }, { v: "multiple_choice", label: "Feleletválasztós" }, { v: "true_false", label: "Igaz / hamis" },
  { v: "text", label: "Rövid szöveges válasz" }, { v: "region", label: "Régió (országon belül)" }
];
const blank = (categoryId: string): EditorQuestion => ({
  type: "country", prompt: "", category_id: categoryId, difficulty: 2, certainty: "fact", country_ids: [], region_id: null,
  options: [{ label: "", is_correct: true, explanation: null }, { label: "", is_correct: false, explanation: null }], correct_text: null, accepted_answers: [],
  explanation: "", sources: [{ url: "", title: "" }], image_url: null, image_alt: "", media_license: null, streetview: null, tags: [], license_grant: false
});

export function QuestionEditor({ initial, countries, categories, regions, isModerator, submissionsEnabled }: Props) {
  const router = useRouter();
  const [q, setQ] = useState<EditorQuestion>(initial ?? blank(categories[0]?.id ?? ""));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dups, setDups] = useState<Dup[]>([]);
  const [countryQuery, setCountryQuery] = useState("");
  const [useSv, setUseSv] = useState(!!initial?.streetview);
  const set = <K extends keyof EditorQuestion>(k: K, v: EditorQuestion[K]) => setQ((p) => ({ ...p, [k]: v }));
  const regionChoices = useMemo(() => regions.filter((r) => r.country_id === q.country_ids[0]), [regions, q.country_ids]);
  const single = q.type === "country" || q.type === "region";
  const sortedCountries = useMemo(() => [...countries].sort((a, b) => a.name.localeCompare(b.name, "hu")), [countries]);
  const shownCountries = sortedCountries.filter((c) => !countryQuery || c.name.toLowerCase().includes(countryQuery.toLowerCase()));

  function payload() {
    return {
      ...q, id: undefined, status: undefined,
      sources: q.sources.filter((s) => s.url.trim()).map((s) => ({ url: s.url.trim(), ...(s.title?.trim() ? { title: s.title.trim() } : {}) })),
      options: q.type === "multiple_choice" ? q.options : [],
      streetview: useSv && q.streetview ? q.streetview : null,
      image_url: q.image_url?.trim() || null
    };
  }
  async function save(submitAfter: boolean) {
    setBusy(true); setMsg(null);
    try {
      const r = await api<{ id: string; duplicates: Dup[] }>(q.id ? `/api/questions/${q.id}` : "/api/questions", { method: q.id ? "PUT" : "POST", body: payload() });
      setDups(r.duplicates);
      if (!q.id) setQ((p) => ({ ...p, id: r.id, status: "draft" }));
      if (submitAfter) {
        await api(`/api/questions/${r.id}/transition`, { body: { action: "submit" } });
        setMsg({ ok: true, text: "Beküldve moderálásra. A státuszt a Beküldéseim oldalon követheted." });
        router.push("/submissions"); router.refresh();
      } else setMsg({ ok: true, text: r.duplicates.length ? "Mentve vázlatként – figyelj a hasonló kérdésekre lent." : "Mentve vázlatként." });
    } catch (e) { setMsg({ ok: false, text: errorText(e) }); }
    setBusy(false);
  }

  if (!submissionsEnabled && !isModerator) return <Notice kind="info">A közösségi kérdésbeküldés jelenleg ki van kapcsolva.</Notice>;
  const editable = !q.status || ["draft", "rejected"].includes(q.status) || isModerator;

  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void save(false); }} noValidate>
      {q.status && <div className="flex items-center gap-2 text-sm">Állapot: <Badge tone={q.status === "approved" ? "ok" : q.status === "rejected" ? "bad" : "brand"}>{q.status}</Badge>{q.status === "approved" && isModerator && <span className="text-xs text-mute">Jóváhagyott kérdés szerkesztése új verziót hoz létre.</span>}</div>}
      {!editable && <Notice kind="info">Ez a kérdés már moderálás alatt áll vagy jóvá lett hagyva, ezért nem szerkeszthető.</Notice>}
      <section className="card grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="label" htmlFor="type">Kérdéstípus</label>
          <select id="type" className="input" value={q.type} onChange={(e) => { set("type", e.target.value); if (e.target.value === "true_false") set("correct_text", "igaz"); }}>{TYPES.map((t) => <option key={t.v} value={t.v}>{t.label}</option>)}</select>
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="prompt">Kérdés szövege</label>
          <textarea id="prompt" className="input" rows={3} maxLength={500} value={q.prompt} onChange={(e) => set("prompt", e.target.value)} placeholder="Pl. Melyik országban használják a „PL” nemzetközi rendszámjelet?" />
        </div>
        <div><label className="label" htmlFor="cat">Kategória</label>
          <select id="cat" className="input" value={q.category_id} onChange={(e) => set("category_id", e.target.value)}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="diff">Nehézség</label>
            <select id="diff" className="input" value={q.difficulty} onChange={(e) => set("difficulty", Number(e.target.value))}><option value={1}>Könnyű</option><option value={2}>Közepes</option><option value={3}>Nehéz</option></select></div>
          <div><label className="label" htmlFor="cert">Bizonyosság</label>
            <select id="cert" className="input" value={q.certainty} onChange={(e) => set("certainty", e.target.value as "fact" | "indicator")}><option value="fact">Ellenőrzött tény</option><option value="indicator">Jellemző jel (nem 100%)</option></select></div>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">{q.type === "country" ? "Helyes ország" : q.type === "region" ? "Ország és helyes régió" : "Kapcsolódó ország(ok)"}</h2>
        <input className="input max-w-xs" placeholder="Ország keresése…" value={countryQuery} onChange={(e) => setCountryQuery(e.target.value)} aria-label="Ország keresése" />
        <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">
          {shownCountries.map((c) => {
            const on = q.country_ids.includes(c.id);
            return <button type="button" key={c.id} aria-pressed={on} className={`chip ${on ? "chip-on" : ""}`}
              onClick={() => set("country_ids", single ? (on ? [] : [c.id]) : on ? q.country_ids.filter((x) => x !== c.id) : [...q.country_ids, c.id].slice(0, 10))}>{c.name}</button>;
          })}
        </div>
        {q.type === "region" && q.country_ids[0] && (
          regionChoices.length ? (
            <div><label className="label" htmlFor="region">Helyes régió</label>
              <select id="region" className="input max-w-sm" value={q.region_id ?? ""} onChange={(e) => set("region_id", e.target.value || null)}>
                <option value="">Válassz…</option>{regionChoices.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
          ) : <p className="text-sm text-mute">Ehhez az országhoz még nincs régióadat (admin: Régiók).</p>
        )}
        {q.type === "country" && (
          <div><label className="label" htmlFor="acc">További elfogadott nevek szabad válaszhoz (vesszővel elválasztva)</label>
            <input id="acc" className="input" value={q.accepted_answers.join(", ")} onChange={(e) => set("accepted_answers", e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} /></div>
        )}
      </section>

      {q.type === "multiple_choice" && (
        <section className="card space-y-3">
          <h2 className="font-semibold">Válaszlehetőségek</h2>
          {q.options.map((o, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-line p-3 md:grid-cols-[auto_1fr_1fr_auto] md:items-center">
              <label className="flex items-center gap-2 text-sm"><input type="radio" name="correct" checked={o.is_correct} onChange={() => set("options", q.options.map((x, j) => ({ ...x, is_correct: j === i })))} /> helyes</label>
              <input className="input" placeholder={`${i + 1}. lehetőség`} value={o.label} onChange={(e) => set("options", q.options.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} aria-label={`${i + 1}. lehetőség`} />
              <input className="input" placeholder="Miért (nem) ez? – opcionális" value={o.explanation ?? ""} onChange={(e) => set("options", q.options.map((x, j) => (j === i ? { ...x, explanation: e.target.value || null } : x)))} aria-label={`${i + 1}. magyarázat`} />
              <button type="button" className="btn btn-ghost p-2" aria-label="Lehetőség törlése" disabled={q.options.length <= 2} onClick={() => set("options", q.options.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
            </div>
          ))}
          {q.options.length < 6 && <button type="button" className="btn" onClick={() => set("options", [...q.options, { label: "", is_correct: false, explanation: null }])}><Plus size={16} /> Lehetőség</button>}
        </section>
      )}
      {q.type === "true_false" && (
        <section className="card"><span className="label">Helyes válasz</span>
          <div className="flex gap-2">{["igaz", "hamis"].map((v) => <button type="button" key={v} className={`chip ${q.correct_text === v ? "chip-on" : ""}`} aria-pressed={q.correct_text === v} onClick={() => set("correct_text", v)}>{v === "igaz" ? "Igaz" : "Hamis"}</button>)}</div></section>
      )}
      {q.type === "text" && (
        <section className="card grid gap-3 md:grid-cols-2">
          <div><label className="label" htmlFor="ct">Helyes válasz</label><input id="ct" className="input" value={q.correct_text ?? ""} onChange={(e) => set("correct_text", e.target.value)} /></div>
          <div><label className="label" htmlFor="acc2">További elfogadott alakok (vesszővel)</label><input id="acc2" className="input" value={q.accepted_answers.join(", ")} onChange={(e) => set("accepted_answers", e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} /></div>
        </section>
      )}

      <section className="card space-y-3">
        <div><label className="label" htmlFor="expl">Magyarázat (min. 20 karakter – mit tanul belőle a játékos?)</label>
          <textarea id="expl" className="input" rows={4} maxLength={2000} value={q.explanation} onChange={(e) => set("explanation", e.target.value)} /></div>
        <div className="space-y-2">
          <span className="label">Források (legalább egy, ellenőrizhető URL – ne másolj szöveget más oldalakról)</span>
          {q.sources.map((s, i) => (
            <div key={i} className="grid gap-2 md:grid-cols-[2fr_1fr_auto]">
              <input className="input" placeholder="https://…" value={s.url} onChange={(e) => set("sources", q.sources.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} aria-label={`${i + 1}. forrás URL`} />
              <input className="input" placeholder="Cím (opcionális)" value={s.title ?? ""} onChange={(e) => set("sources", q.sources.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} aria-label={`${i + 1}. forrás címe`} />
              <button type="button" className="btn btn-ghost p-2" aria-label="Forrás törlése" disabled={q.sources.length <= 1} onClick={() => set("sources", q.sources.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
            </div>
          ))}
          {q.sources.length < 5 && <button type="button" className="btn" onClick={() => set("sources", [...q.sources, { url: "", title: "" }])}><Plus size={16} /> Forrás</button>}
        </div>
        <div><label className="label" htmlFor="tags">Címkék (vesszővel)</label><input id="tags" className="input" value={q.tags.join(", ")} onChange={(e) => set("tags", e.target.value.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 10))} /></div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Média (opcionális)</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <div><label className="label" htmlFor="img">Kép URL (csak szabad licencű vagy saját kép)</label><input id="img" className="input" value={q.image_url ?? ""} onChange={(e) => set("image_url", e.target.value || null)} /></div>
          <div><label className="label" htmlFor="alt">Alternatív szöveg</label><input id="alt" className="input" value={q.image_alt} onChange={(e) => set("image_alt", e.target.value)} /></div>
          <div className="md:col-span-2"><label className="label" htmlFor="lic">Kép licence / felhasználási jogosultság</label><input id="lic" className="input" value={q.media_license ?? ""} onChange={(e) => set("media_license", e.target.value || null)} placeholder="Pl. CC BY-SA 4.0, szerző: … / saját fotó" /></div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={useSv} onChange={(e) => { setUseSv(e.target.checked); if (e.target.checked && !q.streetview) set("streetview", { lat: 0, lng: 0, heading: 0, pitch: 0 }); }} /> Street View-helyszín megadása (a moderátor ellenőrzi a lefedettséget)</label>
        {useSv && q.streetview && (
          <div className="grid gap-3 sm:grid-cols-4">
            {(["lat", "lng", "heading", "pitch"] as const).map((k) => (
              <div key={k}><label className="label" htmlFor={`sv-${k}`}>{{ lat: "Szélesség", lng: "Hosszúság", heading: "Irány (°)", pitch: "Dőlés (°)" }[k]}</label>
                <input id={`sv-${k}`} type="number" step="any" className="input" value={q.streetview?.[k] ?? 0} onChange={(e) => set("streetview", { ...q.streetview!, [k]: Number(e.target.value) })} /></div>
            ))}
            {q.streetview.pano_id && <p className="text-xs text-ok sm:col-span-4">Ellenőrzött panoráma: {q.streetview.pano_id}</p>}
          </div>
        )}
      </section>

      {!isModerator && (
        <label className="card flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1" checked={q.license_grant} onChange={(e) => set("license_grant", e.target.checked)} />
          <span>Kijelentem, hogy a tartalom saját munkám vagy szabad felhasználású (a forrást megjelöltem), és nem kizárólagos felhasználási jogot adok a GeoTrainernek. A szerzőség nálam marad.</span>
        </label>
      )}

      {dups.length > 0 && (
        <Notice kind={dups.some((d) => d.level === "duplicate") ? "error" : "info"}>
          <p className="mb-1 font-medium">Hasonló kérdések az adatbázisban:</p>
          <ul className="list-disc pl-5">{dups.map((d) => <li key={d.id}>{d.prompt} <span className="text-xs">({Math.round(d.similarity * 100)}%{d.level === "duplicate" ? ", duplikátum – így nem küldhető be" : ""})</span></li>)}</ul>
        </Notice>
      )}
      {msg && <Notice kind={msg.ok ? "success" : "error"}>{msg.text}</Notice>}
      {editable && (
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={busy}>Mentés vázlatként</button>
          {(!q.status || q.status === "draft" || q.status === "rejected") && <button type="button" className="btn btn-primary" disabled={busy} onClick={() => save(true)}><Send size={16} aria-hidden /> Mentés és beküldés moderálásra</button>}
        </div>
      )}
    </form>
  );
}
