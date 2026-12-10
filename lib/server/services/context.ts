import { isAdmin, isModerator, type Viewer } from "@/lib/permissions";
import type { AppRole } from "@/types/domain";
import { forbidden, unauthorized } from "../errors";
import type { DataStore } from "../store/types";

/** Szolgáltatás-környezet: tároló + bejelentkezett felhasználó + idő (tesztben rögzíthető). */
export interface Ctx { store: DataStore; viewer: Viewer | null; now: Date }

export function requireViewer(ctx: Ctx): Viewer {
  if (!ctx.viewer) throw unauthorized();
  return ctx.viewer;
}
export function requireRegistered(ctx: Ctx): Viewer {
  const v = requireViewer(ctx);
  if (v.isGuest) throw forbidden("Ehhez regisztrált fiók kell. Vendégként csak gyakorolni lehet.");
  return v;
}
export function requireAdmin(ctx: Ctx): Viewer {
  const v = requireViewer(ctx);
  if (!isAdmin(v)) throw forbidden("Ez a művelet csak adminisztrátoroknak érhető el.");
  return v;
}
export function requireModerator(ctx: Ctx): Viewer {
  const v = requireViewer(ctx);
  if (!isModerator(v)) throw forbidden("Ez a művelet csak moderátoroknak és adminisztrátoroknak érhető el.");
  return v;
}

/** A profil és a szerepek betöltése (a jogosultság mindig az adatbázisból, nem a klienstől származik). */
export async function loadViewer(store: DataStore, userId: string, email: string | null): Promise<Viewer | null> {
  // a profil és a szerepek egyszerre (egy hálózati kör helyett kettő párhuzamosan)
  const [p, roles] = await Promise.all([store.first("profiles", { id: userId }), store.list("user_roles", { where: { user_id: userId } })]);
  if (!p) return null;
  return {
    id: p.id, email, displayName: p.display_name || "Felhasználó", isGuest: p.is_guest, role: p.role === "admin" ? "admin" : "user",
    appRoles: roles.map((r) => r.role as AppRole), settings: p.settings ?? {}
  };
}

/** Auditnapló érzékeny műveletekhez (Master Spec 14, 17). */
export async function audit(ctx: Ctx, action: string, entity: string, entityId: string | null, details: Record<string, unknown> = {}): Promise<void> {
  await ctx.store.insert("audit_logs", { actor_id: ctx.viewer?.id ?? null, action, entity, entity_id: entityId, details, created_at: ctx.now.toISOString() });
}

export async function appSetting<T>(store: DataStore, key: string, fallback: T): Promise<T> {
  const row = await store.first("app_settings", { key });
  return row ? (row.value as T) : fallback;
}
