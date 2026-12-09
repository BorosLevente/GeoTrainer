/**
 * supabase/seed.sql generálása a kurált kezdő tartalomból (lib/seed/build.ts) – ugyanaz a tartalom, mint demo módban.
 * Futtatás: npm run seed:sql   → majd a Supabase SQL Editorban (vagy `supabase db reset`-tel) futtatható.
 * Idempotens: ON CONFLICT DO NOTHING; a kategóriák slug alapján illeszkednek (a 0003-as migráció már létrehozhatta őket).
 * Demo fiókokat és jelszavakat NEM tartalmaz.
 */
import { writeFileSync } from "fs";
import { buildContentSeed } from "../lib/seed/build";

const PK: Record<string, string> = { app_settings: "key", question_countries: "question_id, country_id" };
const TAG = "$seed$";

export function seedSql(): string {
  const seed = buildContentSeed() as Record<string, Record<string, unknown>[]>;
  const catSlug = new Map((seed.categories ?? []).map((c) => [c.id as string, c.slug as string]));
  const out = ["-- GENERÁLT FÁJL (npm run seed:sql) – ne szerkeszd kézzel. Forrás: lib/seed/build.ts", "begin;"];
  for (const [table, rows] of Object.entries(seed)) {
    if (!rows?.length) continue;
    const prepared = rows.map((r) => ("category_id" in r && r.category_id ? { ...r, _cat_slug: catSlug.get(r.category_id as string) } : r));
    const json = JSON.stringify(prepared).split(TAG).join("");
    const conflict = table === "categories" ? "(slug)" : `(${PK[table] ?? "id"})`;
    const record = prepared.some((r) => "_cat_slug" in r)
      ? `jsonb_populate_record(null::public.${table}, r || jsonb_build_object('category_id', (select c.id from public.categories c where c.slug = r->>'_cat_slug')))`
      : `jsonb_populate_record(null::public.${table}, r)`;
    out.push(`insert into public.${table} select (${record}).* from jsonb_array_elements(${TAG}${json}${TAG}::jsonb) r on conflict ${conflict} do nothing;`);
  }
  out.push("commit;", "");
  return out.join("\n");
}

if (process.argv[1]?.includes("generate-seed-sql")) {
  writeFileSync("supabase/seed.sql", seedSql(), "utf8");
  console.log("supabase/seed.sql kész");
}
