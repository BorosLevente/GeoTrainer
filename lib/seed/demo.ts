import { hashPassword } from "@/lib/server/auth/password";
import type { Snapshot } from "@/lib/server/store/memory";
import { buildContentSeed } from "./build";
import { stableId } from "./ids";

/**
 * HELYI DEMO-FIÓKOK – csak a demo módhoz (helyi JSON-adatbázis), Supabase módban nem léteznek.
 * Ezek nyilvános tesztjelszavak: a demo módot SOHA ne tedd elérhetővé nyilvános hálózaton.
 */
export const DEMO_ACCOUNTS = [
  { key: "admin", email: "admin@geotrainer.local", password: "Demo-Admin-2026", name: "Demo Admin", role: "admin" as const, appRoles: [] as ("moderator" | "teacher")[] },
  { key: "moderator", email: "moderator@geotrainer.local", password: "Demo-Moderator-2026", name: "Demo Moderátor", role: "user" as const, appRoles: ["moderator" as const] },
  { key: "teacher", email: "tanar@geotrainer.local", password: "Demo-Tanar-2026", name: "Demo Tanár", role: "user" as const, appRoles: ["teacher" as const] },
  { key: "student", email: "diak@geotrainer.local", password: "Demo-Diak-2026", name: "Demo Diák", role: "user" as const, appRoles: [] }
];
export const DEMO_CLASS_CODE = "DEMO2026";
export const demoUserId = (key: string) => stableId("demo-user", key);

/** A demo-adatbázis kezdőállapota: tartalom + demo-fiókok + egy üres demo osztály. Gyakorlási adatot NEM generál (nincs hamis statisztika). */
export function buildDemoSnapshot(): Snapshot {
  const content = buildContentSeed();
  const now = new Date().toISOString();
  const accounts = DEMO_ACCOUNTS.map((a) => ({ id: demoUserId(a.key), email: a.email, password_hash: hashPassword(a.password), created_at: now }));
  const profiles = DEMO_ACCOUNTS.map((a) => ({ id: demoUserId(a.key), display_name: a.name, role: a.role, settings: {}, is_guest: false, created_at: now, updated_at: now }));
  const roles = DEMO_ACCOUNTS.flatMap((a) => a.appRoles.map((role) => ({ user_id: demoUserId(a.key), role, granted_by: null, created_at: now })));
  const classId = stableId("demo-class", "1");
  return {
    ...content,
    demo_accounts: accounts, profiles, user_roles: roles,
    classes: [{ id: classId, teacher_id: demoUserId("teacher"), name: "Demó osztály", invite_code: DEMO_CLASS_CODE, is_archived: false, created_at: now }],
    class_members: [{ class_id: classId, user_id: demoUserId("student"), joined_at: now }]
  } as Snapshot;
}
