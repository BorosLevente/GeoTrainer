/**
 * Valódi PostgreSQL-ellenőrzés (PGlite, WASM – Docker nélkül): a migrációk sorban lefutnak, a generált seed betölthető
 * (kétszer is – idempotens), és az RLS / jogosultságok a "authenticated" szerepkörrel tényleg érvényesülnek.
 * Korlát: a Supabase auth/storage sémát a supabase/tests/local_stub.sql helyettesíti; éles Supabase-en külön ellenőrizni kell
 * (docs/DATABASE_SETUP.md, supabase/tests/rls_local_check.sql).
 */
import { beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync, readdirSync } from "fs";
import path from "path";
import { seedSql } from "../scripts/generate-seed-sql";

const root = path.resolve(__dirname, "..");
let db: PGlite;
const A = "00000000-0000-4000-8000-00000000000a"; // admin
const T = "00000000-0000-4000-8000-00000000000b"; // tanár
const S = "00000000-0000-4000-8000-00000000000c"; // diák
const X = "00000000-0000-4000-8000-00000000000d"; // kívülálló

async function as<T>(uid: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false); set role ${uid ? "authenticated" : "anon"};`);
  try { return await fn(); } finally { await db.exec("reset role;"); }
}
const denied = async (sql: string, uid: string) => { try { await as(uid, () => db.query(sql)); return false; } catch (e) { return /permission denied|row-level security/i.test((e as Error).message); } };
const rows = async (sql: string, uid: string | null) => (await as(uid, () => db.query(sql))).rows;

beforeAll(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(readFileSync(path.join(root, "supabase/tests/local_stub.sql"), "utf8"));
  for (const f of readdirSync(path.join(root, "supabase/migrations")).sort()) await db.exec(readFileSync(path.join(root, "supabase/migrations", f), "utf8"));
  const seed = seedSql();
  await db.exec(seed);
  await db.exec(seed); // idempotens
  for (const [id, mail] of [[A, "a@x.hu"], [T, "t@x.hu"], [S, "s@x.hu"], [X, "x@x.hu"]]) await db.exec(`insert into auth.users (id, email) values ('${id}', '${mail}') on conflict do nothing;`);
  await db.exec(`
    insert into public.profiles (id, display_name, role) values ('${A}','Admin','admin'),('${T}','Tanár','user'),('${S}','Diák','user'),('${X}','Más','user') on conflict (id) do update set role = excluded.role;
    insert into public.user_roles (user_id, role) values ('${T}','teacher');
    insert into public.classes (id, teacher_id, name, invite_code) values ('00000000-0000-4000-8000-0000000000c1','${T}','8.B','ABCD2345');
    insert into public.class_members (class_id, user_id) values ('00000000-0000-4000-8000-0000000000c1','${S}');
    insert into public.audit_logs (actor_id, action, entity) values ('${A}','test','x');`);
}, 120_000);

describe("migrációk és seed (PGlite)", () => {
  it("a seed betöltődött: jóváhagyott kérdések, országok, kategóriák slug-illesztéssel", async () => {
    const [{ q }] = (await db.query<{ q: number }>("select count(*)::int q from public.questions where status = 'approved'")).rows;
    const [{ c }] = (await db.query<{ c: number }>("select count(*)::int c from public.countries")).rows;
    const [{ n }] = (await db.query<{ n: number }>("select count(*)::int n from public.questions where category_id is null")).rows;
    expect(q).toBeGreaterThan(100); expect(c).toBeGreaterThan(40); expect(n).toBe(0);
  });
  it("a státuszmező csak az engedélyezett értékeket fogadja", async () => {
    await expect(db.exec("update public.questions set status = 'published' where true")).rejects.toThrow();
  });
});

describe("RLS / jogosultság valódi Postgres-szerepkörökkel", () => {
  it("a helyes válaszokat tartalmazó táblák a kliensnek zártak (authenticated és anon)", async () => {
    for (const t of ["questions", "question_options", "question_countries"]) {
      expect(await denied(`select * from public.${t} limit 1`, S), t).toBe(true);
      expect(await denied(`select * from public.${t} limit 1`, A), `${t} admin`).toBe(true);
    }
  });
  it("a kliens nem írhat eredményt (attempts / practice_sessions)", async () => {
    expect(await denied(`insert into public.practice_sessions (user_id, settings) values ('${S}', '{}')`, S)).toBe(true);
    expect(await denied(`update public.attempts set is_correct = true where true`, S)).toBe(true);
  });
  it("osztály: a tag és a tanár látja, kívülálló nem; diák csak a saját tagságát látja", async () => {
    expect(await rows("select id from public.classes", T)).toHaveLength(1);
    expect(await rows("select id from public.classes", S)).toHaveLength(1);
    expect(await rows("select id from public.classes", X)).toHaveLength(0);
    expect(await rows("select user_id from public.class_members", X)).toHaveLength(0);
  });
  it("audit napló: csak admin", async () => {
    expect(await rows("select id from public.audit_logs", A)).toHaveLength(1);
    expect(await rows("select id from public.audit_logs", S)).toHaveLength(0);
  });
  it("szerepkör nem adható magunknak; a profil role mezője nem írható", async () => {
    expect(await denied(`insert into public.user_roles (user_id, role) values ('${S}', 'moderator')`, S)).toBe(true);
    let changed = false;
    try { await as(S, () => db.query(`update public.profiles set role = 'admin' where id = '${S}'`)); changed = (await db.query<{ role: string }>(`select role from public.profiles where id = '${S}'`)).rows[0].role === "admin"; } catch { /* elutasítva */ }
    expect(changed).toBe(false);
  });
  it("anon semmit sem olvas a public sémából", async () => {
    expect(await denied("select * from public.countries limit 1", "")).toBe(true);
  });
});
