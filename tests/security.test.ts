import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "fs";
import path from "path";
import { canAccessAdmin, canReadPracticeData, canReadUserData, sanitizeProfileUpdate, isRole } from "@/lib/permissions";

const root = path.resolve(__dirname, "..");
const sql = (f: string) => readFileSync(path.join(root, "supabase/migrations", f), "utf8");
const m4 = sql("0004_security_hardening.sql");
const m5 = sql("0005_admin_questions_storage.sql");
const policyBlock = (s: string, name: string) => { const i = s.indexOf(`create policy ${name} `); expect(i, `policy ${name} hiányzik`).toBeGreaterThan(-1); return s.slice(i, s.indexOf(";", i)); };

function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    if (["node_modules", ".next", ".git"].includes(f)) continue;
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out); else if (/\.(ts|tsx|mjs|js)$/.test(f)) out.push(p);
  }
  return out;
}

describe("jogosultsági logika (egység)", () => {
  it("csak az admin szerep fér az admin felülethez", () => {
    expect(canAccessAdmin("admin")).toBe(true);
    for (const r of ["user", "teacher", "ADMIN", "", null, undefined, 1]) expect(canAccessAdmin(r)).toBe(false);
  });
  it("a tanár nem kap automatikusan admin jogot (ismeretlen szerep sem admin)", () => {
    expect(isRole("teacher")).toBe(false);
    expect(canAccessAdmin("teacher")).toBe(false);
  });
  it("az admin sem olvashatja más gyakorlási adatait", () => {
    expect(canReadPracticeData("admin-id", "admin", "student-id")).toBe(false);
    expect(canReadPracticeData("u1", "user", "u1")).toBe(true);
    expect(canReadUserData(null, "u1")).toBe(false);
  });
  it("a profilfrissítésből kiszűri a role/id mezőket (kliensoldali védőháló)", () => {
    expect(sanitizeProfileUpdate({ display_name: "Anna", role: "admin", id: "x" })).toEqual({ display_name: "Anna" });
    expect(sanitizeProfileUpdate({ role: "admin" })).toEqual({});
  });
});

describe("migrationök statikus ellenőrzése (NEM helyettesíti a valós RLS-tesztet: tests-integration/)", () => {
  it("a profiles_update_own nem hivatkozik önmagára (rekurzió megszűnt)", () => {
    const b = policyBlock(m4, "profiles_update_own");
    expect(b).not.toMatch(/from\s+public\.profiles/i);
    expect(b).not.toMatch(/select/i);
    expect(b).toMatch(/id = auth\.uid\(\)/);
  });
  it("a role oszlopra nincs UPDATE jog, csak a display_name-re; trigger is védi", () => {
    expect(m4).toMatch(/grant update \(display_name\) on public\.profiles to authenticated/);
    expect(m4).not.toMatch(/grant update on public\.profiles/);
    expect(m4).toMatch(/protect_profile_columns/);
    expect(m4).toMatch(/new\.role is distinct from old\.role/);
  });
  it("nincs olyan profiles-szabály, amely klienstől admin-írást engedne", () => {
    expect(m4).not.toMatch(/create policy profiles_admin_all/);
    expect(m4).toMatch(/drop policy if exists profiles_admin_all/);
  });
  it("anon minden jogát visszavonja a public sémában", () => {
    expect(m4).toMatch(/revoke all on all tables in schema public from anon/);
  });
  it("a gyakorlási adatok szabályaiban nincs admin-kivétel", () => {
    for (const n of ["sessions_select_own", "sessions_insert_own", "sessions_update_own", "attempts_own_select", "attempts_own_insert", "favorites_select_own", "favorites_insert_own", "favorites_delete_own"]) {
      expect(policyBlock(m4, n), n).not.toMatch(/is_admin/);
    }
  });
  it("attempts: nincs UPDATE/DELETE jog és policy; beszúrás csak lezáratlan saját munkamenetbe", () => {
    expect(m4).toMatch(/grant select, insert on public\.attempts to authenticated/);
    expect(m4).not.toMatch(/on public\.attempts for (update|delete|all)/);
    expect(policyBlock(m4, "attempts_own_insert")).toMatch(/finished_at is null/);
  });
  it("a tartalmi írás csak is_admin()-nal lehetséges", () => {
    expect(m4).toMatch(/_admin_write.*for all to authenticated using \(public\.is_admin\(\)\) with check \(public\.is_admin\(\)\)/s);
  });
  it("az admin_save_question ellenőrzi az adminságot és nem hívható anon-ként", () => {
    expect(m5).toMatch(/if auth\.uid\(\) is null or not public\.is_admin\(\)/);
    expect(m5).toMatch(/revoke all on function public\.admin_save_question\(jsonb\) from public, anon/);
  });
  it("a Storage-írás adminra korlátozott, a bucket méret- és típuskorlátos", () => {
    for (const n of ["qi_admin_insert", "qi_admin_update", "qi_admin_delete"]) expect(policyBlock(m5, n)).toMatch(/is_admin\(\)/);
    expect(m5).toMatch(/file_size_limit/); expect(m5).toMatch(/allowed_mime_types/);
  });
});

describe("titokvédelem a kódban", () => {
  const files = ["app", "components", "lib", "middleware.ts", "types"].flatMap((p) => { const full = path.join(root, p); return statSync(full).isDirectory() ? walk(full) : [full]; });
  it("a service_role kulcs sehol nem szerepel a futó alkalmazás kódjában", () => {
    for (const f of files) expect(readFileSync(f, "utf8"), f).not.toMatch(/service_role|SERVICE_ROLE/i);
  });
  it("nincs NEXT_PUBLIC_ előtagú titok", () => {
    for (const f of files) expect(readFileSync(f, "utf8"), f).not.toMatch(/NEXT_PUBLIC_[A-Z_]*(SERVICE|SECRET)/);
  });
  it(".gitignore védi az .env fájlokat", () => {
    const g = readFileSync(path.join(root, ".gitignore"), "utf8");
    expect(g).toMatch(/^\.env\.local$/m); expect(g).toMatch(/^node_modules$/m);
  });
});
