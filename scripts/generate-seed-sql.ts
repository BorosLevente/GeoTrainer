/**
 * supabase/seed.sql generálása a kurált kezdő tartalomból (lib/seed/build.ts) – ugyanaz a tartalom, mint demo módban.
 * Futtatás: npm run seed:sql   → majd a Supabase SQL Editorban (vagy `supabase db reset`-tel) futtatható.
 * Idempotens: ON CONFLICT DO NOTHING; a kategóriák slug alapján illeszkednek (a 0003-as migráció már létrehozhatta őket).
 * Demo fiókokat és jelszavakat NEM tartalmaz.
 */
import { mkdirSync, rmSync, writeFileSync } from "fs";
import { buildContentSeed } from "../lib/seed/build";

const PK: Record<string, string> = { app_settings: "key", question_countries: "question_id, country_id" };
const TAG = "$seed$";

export function seedStatements(): string[] {
  const seed = buildContentSeed() as Record<string, Record<string, unknown>[]>;
  const catSlug = new Map((seed.categories ?? []).map((c) => [c.id as string, c.slug as string]));
  const out: string[] = [];
  for (const [table, all] of Object.entries(seed)) {
    if (!all?.length) continue;
    // nagy táblák darabolva (a Supabase SQL Editor méretkorlátja miatt)
    for (let i = 0; i < all.length; i += 400) {
    const rows = all.slice(i, i + 400);
    const prepared = rows.map((r) => ("category_id" in r && r.category_id ? { ...r, _cat_slug: catSlug.get(r.category_id as string) } : r));
    const json = JSON.stringify(prepared).split(TAG).join("");
    const conflict = table === "categories" ? "(slug)" : `(${PK[table] ?? "id"})`;
    const record = prepared.some((r) => "_cat_slug" in r)
      ? `jsonb_populate_record(null::public.${table}, r || jsonb_build_object('category_id', (select c.id from public.categories c where c.slug = r->>'_cat_slug')))`
      : `jsonb_populate_record(null::public.${table}, r)`;
    out.push(`insert into public.${table} select (${record}).* from jsonb_array_elements(${TAG}${json}${TAG}::jsonb) r on conflict ${conflict} do nothing;`);
    }
  }
  return out;
}

const HEAD = "-- GENERÁLT FÁJL (npm run seed:sql) – ne szerkeszd kézzel. Forrás: lib/seed/build.ts";
export function seedSql(): string {
  return [HEAD, "begin;", ...seedStatements(), "commit;", ""].join("\n");
}

/** Kisebb részek (~700 KB) a Supabase SQL Editorhoz; sorrendben futtatandók. */
export function seedParts(limit = 700_000): string[] {
  const parts: string[][] = [[]]; let size = 0;
  for (const st of seedStatements()) {
    if (size + st.length > limit && parts[parts.length - 1].length) { parts.push([]); size = 0; }
    parts[parts.length - 1].push(st); size += st.length;
  }
  return parts.map((p, i) => [`${HEAD} – ${i + 1}/${parts.length}. rész`, "begin;", ...p, "commit;", ""].join("\n"));
}

if (process.argv[1]?.includes("generate-seed-sql")) {
  writeFileSync("supabase/seed.sql", seedSql(), "utf8");
  rmSync("supabase/seed-parts", { recursive: true, force: true });
  mkdirSync("supabase/seed-parts", { recursive: true });
  const parts = seedParts();
  parts.forEach((p, i) => writeFileSync(`supabase/seed-parts/part-${String(i + 1).padStart(2, "0")}.sql`, p, "utf8"));
  console.log(`supabase/seed.sql kész (+ ${parts.length} rész a supabase/seed-parts mappában)`);
}
