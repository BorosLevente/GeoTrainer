/** Admin tartalomszerkesztő mezőleírásai (a validáció szerveroldalon: lib/server/services/admin.ts ADMIN_TABLES). */
export type FieldKind = "text" | "textarea" | "number" | "url" | "select" | "ref" | "differences";
export interface Field { key: string; label: string; kind: FieldKind; options?: { v: string; label: string }[]; ref?: "countries" | "categories" | "clues"; required?: boolean; list?: boolean }

const CONT = ["Afrika", "Antarktisz", "Ázsia", "Európa", "Észak-Amerika", "Óceánia", "Dél-Amerika"].map((v) => ({ v, label: v }));
const COV = [{ v: "unknown", label: "Nem ellenőrzött" }, { v: "official", label: "Hivatalos" }, { v: "partial", label: "Részleges" }, { v: "none", label: "Nincs" }];

export const TABLE_FIELDS: Record<string, { title: string; fields: Field[]; editable: boolean }> = {
  countries: { title: "Országok", editable: true, fields: [
    { key: "iso2", label: "ISO2", kind: "text", required: true, list: true }, { key: "name_hu", label: "Magyar név", kind: "text", required: true, list: true },
    { key: "name_en", label: "Angol név", kind: "text", required: true }, { key: "continent", label: "Kontinens", kind: "select", options: CONT, required: true, list: true },
    { key: "coverage_status", label: "Street View", kind: "select", options: COV, list: true }, { key: "rollout_phase", label: "Bevezetési fázis (1–5)", kind: "number" },
    { key: "source_url", label: "Forrás URL", kind: "url" }, { key: "license", label: "Licenc", kind: "text" }
  ] },
  regions: { title: "Régiók", editable: true, fields: [
    { key: "country_id", label: "Ország", kind: "ref", ref: "countries", required: true, list: true }, { key: "name_hu", label: "Magyar név", kind: "text", required: true, list: true },
    { key: "name_en", label: "Angol név", kind: "text", required: true }, { key: "code", label: "Kód", kind: "text", list: true }, { key: "kind", label: "Típus (pl. megye)", kind: "text", list: true },
    { key: "source_url", label: "Forrás URL", kind: "url" }, { key: "license", label: "Licenc", kind: "text" }
  ] },
  categories: { title: "Kategóriák", editable: true, fields: [
    { key: "slug", label: "Azonosító", kind: "text", required: true, list: true }, { key: "name_hu", label: "Név", kind: "text", required: true, list: true }, { key: "description", label: "Leírás", kind: "textarea" }
  ] },
  clues: { title: "Tananyagok", editable: true, fields: [
    { key: "title", label: "Cím", kind: "text", required: true, list: true }, { key: "country_id", label: "Ország", kind: "ref", ref: "countries", required: true, list: true },
    { key: "category_id", label: "Kategória", kind: "ref", ref: "categories", required: true, list: true }, { key: "difficulty", label: "Nehézség (1–3)", kind: "number", required: true },
    { key: "description", label: "Leírás", kind: "textarea" }, { key: "tips", label: "Felismerési tipp", kind: "textarea" }, { key: "source_url", label: "Forrás URL", kind: "url" }, { key: "license", label: "Licenc", kind: "text" }
  ] },
  clue_images: { title: "Tananyag-képek", editable: true, fields: [
    { key: "clue_id", label: "Tananyag", kind: "ref", ref: "clues", required: true, list: true }, { key: "url", label: "Kép URL", kind: "url", required: true, list: true },
    { key: "alt_text", label: "Alternatív szöveg", kind: "text", required: true }, { key: "attribution", label: "Szerző / forrásjelölés", kind: "text" },
    { key: "source_url", label: "Forrás URL", kind: "url" }, { key: "license", label: "Licenc", kind: "text", required: true, list: true }
  ] },
  country_comparisons: { title: "Összehasonlítások", editable: true, fields: [
    { key: "country_a_id", label: "A ország", kind: "ref", ref: "countries", required: true, list: true }, { key: "country_b_id", label: "B ország", kind: "ref", ref: "countries", required: true, list: true },
    { key: "title", label: "Cím", kind: "text", required: true, list: true }, { key: "summary", label: "Összefoglaló", kind: "textarea" },
    { key: "differences", label: "Különbségek", kind: "differences" }, { key: "source_url", label: "Forrás URL", kind: "url" }, { key: "license", label: "Licenc", kind: "text" }
  ] },
  coverage_records: { title: "Lefedettségi napló", editable: false, fields: [
    { key: "country_id", label: "Ország", kind: "ref", ref: "countries", required: true, list: true }, { key: "status", label: "Állapot", kind: "select", options: COV, required: true, list: true },
    { key: "method", label: "Módszer", kind: "text", list: true }, { key: "notes", label: "Megjegyzés", kind: "textarea", list: true }, { key: "source_url", label: "Forrás URL", kind: "url" }
  ] }
};
