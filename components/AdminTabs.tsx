"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminCrud, type Opt, type RelationName, type TableCfg } from "./AdminCrud";
import { QuestionEditor } from "./QuestionEditor";
import { Notice } from "./Notice";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { categorySchema, clueImageSchema, clueSchema, CONTINENTS, countrySchema } from "@/lib/schemas";

const cont: Opt[] = CONTINENTS.map((v) => ({ value: v, label: v }));
const src: TableCfg["fields"] = [{ name: "source_url", label: "Forrás URL" }, { name: "license", label: "Licenc" }];
const diff = { name: "difficulty", label: "Nehézség (1–3)", kind: "number" as const, required: true };

export const cfgs: TableCfg[] = [
  { key: "countries", title: "Országok", table: "countries", order: "name_hu", searchCols: ["name_hu", "name_en", "iso2"], filter: { name: "continent", label: "Kontinens", options: cont },
    schema: countrySchema, listCols: ["iso2", "name_hu", "name_en", "continent"],
    deleteWarning: "A törlés a hozzá tartozó tananyagokat és kérdés-kapcsolatokat is törli (a kérdések megmaradnak).",
    fields: [{ name: "iso2", label: "ISO2 kód", required: true, upper: true, hint: "Pl. HU" }, { name: "name_hu", label: "Magyar név", required: true }, { name: "name_en", label: "Angol név", required: true },
      { name: "continent", label: "Kontinens", kind: "select", options: cont, required: true }, ...src] },
  { key: "categories", title: "Kategóriák", table: "categories", order: "name_hu", searchCols: ["name_hu", "slug"], schema: categorySchema, listCols: ["slug", "name_hu", "description"],
    deleteWarning: "A kategóriához tartozó tananyagok és kérdések megmaradnak, de kategória nélkül.",
    fields: [{ name: "slug", label: "Azonosító (slug)", required: true, hint: "Kisbetű, szám, kötőjel" }, { name: "name_hu", label: "Magyar megnevezés", required: true }, { name: "description", label: "Leírás", kind: "textarea" }] },
  { key: "clues", title: "Tananyagok", table: "clues", order: "title", searchCols: ["title"], schema: clueSchema, listCols: ["title", "country_id", "category_id", "difficulty"],
    deleteWarning: "A tananyag képei és a felhasználók kedvenc-jelölései is törlődnek.",
    fields: [{ name: "title", label: "Cím", required: true }, { name: "country_id", label: "Ország", relation: "countries", required: true }, { name: "category_id", label: "Kategória", relation: "categories", required: true },
      { name: "description", label: "Leírás", kind: "textarea" }, { name: "tips", label: "Felismerési tipp", kind: "textarea" }, diff, ...src] },
  { key: "clue_images", title: "Tananyagképek", table: "clue_images", searchCols: ["alt_text", "attribution"], schema: clueImageSchema, listCols: ["clue_id", "alt_text", "license"],
    fields: [{ name: "clue_id", label: "Tananyag", relation: "clues", required: true }, { name: "url", label: "Kép", kind: "image", required: true }, { name: "alt_text", label: "Alternatív szöveg", required: true },
      { name: "attribution", label: "Szerzői jelölés" }, ...src] }
];

const TABS = [...cfgs.map((c) => ({ key: c.key, title: c.title })), { key: "questions", title: "Kérdések" }];

export function AdminTabs() {
  const sb = useMemo(() => createClient(), []);
  const [k, setK] = useState(TABS[0].key);
  const [rel, setRel] = useState<Record<RelationName, Opt[]>>({ countries: [], categories: [], clues: [] });
  const [relErr, setRelErr] = useState<string | null>(null);
  const [rawCountries, setRawCountries] = useState<{ id: string; name_hu: string; iso2: string }[]>([]);

  // A legördülők adatai (UUID-ok kézi megadása helyett). Minden módosítás után frissül.
  const loadRelations = useCallback(async () => {
    try {
      const [c, k2, cl] = await Promise.all([
        sb.from("countries").select("id, name_hu, iso2").order("name_hu"),
        sb.from("categories").select("id, name_hu").order("name_hu"),
        sb.from("clues").select("id, title, countries(name_hu)").order("title").limit(500)
      ]);
      const err = c.error ?? k2.error ?? cl.error;
      if (err) return setRelErr(friendlyError(err, "A legördülő listák betöltése"));
      setRelErr(null); setRawCountries(c.data ?? []);
      setRel({
        countries: (c.data ?? []).map((x: any) => ({ value: x.id, label: `${x.name_hu} (${x.iso2})` })),
        categories: (k2.data ?? []).map((x: any) => ({ value: x.id, label: x.name_hu })),
        clues: (cl.data ?? []).map((x: any) => ({ value: x.id, label: `${x.title}${x.countries?.name_hu ? ` – ${x.countries.name_hu}` : ""}` }))
      });
    } catch (e) { setRelErr(friendlyError(e, "A legördülő listák betöltése")); }
  }, [sb]);
  useEffect(() => { loadRelations(); }, [loadRelations]);

  const cfg = cfgs.find((c) => c.key === k);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist">{TABS.map((t) => <button key={t.key} role="tab" aria-selected={k === t.key} className={`chip ${k === t.key ? "chip-on" : ""}`} onClick={() => setK(t.key)}>{t.title}</button>)}</div>
      {relErr && <Notice kind="error">{relErr}</Notice>}
      {cfg ? <AdminCrud key={cfg.key} cfg={cfg} relations={rel} onChanged={loadRelations} />
        : <QuestionEditor countries={rawCountries} categories={rel.categories} />}
    </div>);
}
