import { z } from "zod";
import { CONTINENTS } from "@/lib/schemas";
import type { AppRole, TableName } from "@/types/domain";
import { badRequest, notFound } from "../errors";
import type { Where } from "../store/types";
import { audit, requireAdmin, type Ctx } from "./context";

/**
 * Adminisztrációs CRUD a tartalmi törzsadatokra (országok, régiók, kategóriák, tananyagok, képek, összehasonlítások,
 * lefedettség). Minden írás admin-jogosultsághoz kötött, validált és auditnaplózott.
 */
const optUrl = z.union([z.string().trim().url("Érvénytelen URL"), z.literal("")]).nullable().optional().transform((v) => v || null);
const optText = z.string().trim().max(2000).nullable().optional().transform((v) => v || null);
const uuid = z.string().uuid("Válassz a listából");

export const ADMIN_TABLES = {
  countries: z.object({
    iso2: z.string().trim().regex(/^[A-Za-z]{2}$/, "Az ISO-kód pontosan 2 betű").transform((v) => v.toUpperCase()),
    name_hu: z.string().trim().min(1, "Kötelező").max(100), name_en: z.string().trim().min(1, "Kötelező").max(100),
    continent: z.enum(CONTINENTS), coverage_status: z.enum(["unknown", "official", "partial", "none"]).default("unknown"),
    rollout_phase: z.coerce.number().int().min(1).max(5).default(1), source_url: optUrl, license: optText
  }),
  regions: z.object({
    country_id: uuid, code: optText, name_hu: z.string().trim().min(1).max(100), name_en: z.string().trim().min(1).max(100),
    kind: z.string().trim().min(1).max(40).default("region"), source_url: optUrl, license: optText
  }),
  categories: z.object({
    slug: z.string().trim().regex(/^[a-z0-9-]+$/, "Csak kisbetű, szám, kötőjel"), name_hu: z.string().trim().min(1).max(100), description: optText
  }),
  clues: z.object({
    title: z.string().trim().min(1).max(200), country_id: uuid, category_id: uuid, description: z.string().trim().max(4000).default(""),
    tips: optText, difficulty: z.coerce.number().int().min(1).max(3), source_url: optUrl, license: optText
  }),
  clue_images: z.object({
    clue_id: uuid, url: z.string().trim().url("Érvénytelen kép URL"), alt_text: z.string().trim().min(1, "Az alternatív szöveg kötelező").max(300),
    attribution: optText, source_url: optUrl, license: z.string().trim().min(1, "A licenc kötelező").max(300)
  }),
  country_comparisons: z.object({
    country_a_id: uuid, country_b_id: uuid, title: z.string().trim().min(1).max(200), summary: z.string().trim().max(2000).default(""),
    differences: z.array(z.object({ topic: z.string().trim().min(1).max(80), a: z.string().trim().min(1).max(200), b: z.string().trim().min(1).max(200) })).max(20).default([]),
    source_url: optUrl, license: optText
  }).refine((v) => v.country_a_id !== v.country_b_id, { message: "Két különböző ország kell", path: ["country_b_id"] }),
  coverage_records: z.object({
    country_id: uuid, status: z.enum(["unknown", "official", "partial", "none"]), method: z.string().trim().max(60).default("manual"),
    notes: optText, source_url: optUrl
  })
} as const;
export type AdminTable = keyof typeof ADMIN_TABLES;
export const isAdminTable = (t: string): t is AdminTable => t in ADMIN_TABLES;

const ORDER: Record<AdminTable, string> = {
  countries: "name_hu", regions: "name_hu", categories: "name_hu", clues: "title", clue_images: "created_at", country_comparisons: "title", coverage_records: "checked_at"
};

export async function adminList(ctx: Ctx, table: AdminTable, where?: Where) {
  requireAdmin(ctx);
  return ctx.store.list(table as TableName, { where, order: [{ col: ORDER[table], asc: table !== "coverage_records" }], limit: 2000 });
}

export async function adminCreate(ctx: Ctx, table: AdminTable, raw: unknown) {
  const v = requireAdmin(ctx);
  const data = ADMIN_TABLES[table].parse(raw) as Record<string, unknown>;
  if (table === "coverage_records") Object.assign(data, { checked_by: v.id, checked_at: ctx.now.toISOString() });
  const [row] = await ctx.store.insert(table as TableName, data as never);
  if (table === "coverage_records") await ctx.store.update("countries", { id: data.country_id as string }, { coverage_status: data.status as never });
  await audit(ctx, `${table}.create`, table, (row as { id?: string }).id ?? null, { data });
  return row;
}

export async function adminUpdate(ctx: Ctx, table: AdminTable, id: string, raw: unknown) {
  requireAdmin(ctx);
  if (table === "coverage_records") throw badRequest("A lefedettségi naplóbejegyzés nem módosítható; rögzíts újat.");
  const data = ADMIN_TABLES[table].parse(raw) as Record<string, unknown>;
  const rows = await ctx.store.update(table as TableName, { id }, data as never);
  if (!rows.length) throw notFound();
  await audit(ctx, `${table}.update`, table, id, { data });
  return rows[0];
}

export async function adminDelete(ctx: Ctx, table: AdminTable, id: string) {
  requireAdmin(ctx);
  const n = await ctx.store.remove(table as TableName, { id });
  if (!n) throw notFound();
  await audit(ctx, `${table}.delete`, table, id);
}

/* ------------------------------------------------------------------ felhasználók és szerepek */

export async function listUsers(ctx: Ctx) {
  requireAdmin(ctx);
  const [profiles, roles] = await Promise.all([ctx.store.list("profiles", { order: [{ col: "created_at", asc: false }], limit: 1000 }), ctx.store.list("user_roles")]);
  return profiles.map((p) => ({ id: p.id, display_name: p.display_name, role: p.role, is_guest: p.is_guest, created_at: p.created_at, appRoles: roles.filter((r) => r.user_id === p.id).map((r) => r.role) }));
}

/** Moderátor/tanár szerep kiosztása. Az ADMIN szerep szándékosan NEM adható a felületről (csak SQL-ből, docs/DATABASE_SETUP.md). */
export async function setUserRole(ctx: Ctx, userId: string, raw: unknown) {
  const v = requireAdmin(ctx);
  const { role, grant } = z.object({ role: z.enum(["moderator", "teacher"]), grant: z.boolean() }).parse(raw);
  const p = await ctx.store.first("profiles", { id: userId });
  if (!p) throw notFound("A felhasználó nem található.");
  if (p.is_guest) throw badRequest("Vendégfiók nem kaphat szerepet.");
  if (grant) await ctx.store.upsert("user_roles", { user_id: userId, role: role as AppRole, granted_by: v.id }, ["user_id", "role"], { ignoreDuplicates: true });
  else await ctx.store.remove("user_roles", { user_id: userId, role });
  await audit(ctx, grant ? "role.grant" : "role.revoke", "profile", userId, { role });
}

/* ------------------------------------------------------------------ alkalmazásbeállítások, audit */

export const SETTING_KEYS = ["gamification_enabled", "leaderboard_enabled", "community_submissions_enabled", "ai_assistant_enabled"] as const;
export async function getSettings(ctx: Ctx): Promise<Record<string, boolean>> {
  const rows = await ctx.store.list("app_settings");
  return Object.fromEntries(SETTING_KEYS.map((k) => [k, rows.find((r) => r.key === k)?.value === true]));
}
export async function setSetting(ctx: Ctx, raw: unknown) {
  const v = requireAdmin(ctx);
  const { key, value } = z.object({ key: z.enum(SETTING_KEYS), value: z.boolean() }).parse(raw);
  await ctx.store.upsert("app_settings", { key, value, updated_by: v.id, updated_at: ctx.now.toISOString() }, ["key"]);
  await audit(ctx, "setting.update", "app_setting", key, { value });
}

export async function listAudit(ctx: Ctx, limit = 200) {
  requireAdmin(ctx);
  const [logs, profiles] = await Promise.all([ctx.store.list("audit_logs", { order: [{ col: "created_at", asc: false }], limit }), ctx.store.list("profiles")]);
  return logs.map((l) => ({ ...l, actorName: profiles.find((p) => p.id === l.actor_id)?.display_name ?? null }));
}
