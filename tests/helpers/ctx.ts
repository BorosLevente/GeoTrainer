import { MemoryStore } from "@/lib/server/store/memory";
import { buildDemoSnapshot, demoUserId } from "@/lib/seed/demo";
import { loadViewer, type Ctx } from "@/lib/server/services/context";
import type { Viewer } from "@/lib/permissions";

let cachedSnapshot: ReturnType<typeof buildDemoSnapshot> | null = null;
/** A demo-seed egyszer épül fel (scrypt-hash lassú), utána minden teszt friss másolatot kap. */
export function freshStore(): MemoryStore {
  cachedSnapshot ??= buildDemoSnapshot();
  return new MemoryStore(cachedSnapshot);
}

export async function ctxFor(store: MemoryStore, key: "admin" | "moderator" | "teacher" | "student" | null, now = new Date("2026-06-01T10:00:00Z")): Promise<Ctx> {
  const viewer = key ? await loadViewer(store, demoUserId(key), `${key}@geotrainer.local`) : null;
  return { store, viewer, now };
}

export async function newUser(store: MemoryStore, id: string, opts: Partial<Viewer> = {}): Promise<Viewer> {
  await store.insert("profiles", { id, display_name: opts.displayName ?? id, role: opts.role ?? "user", is_guest: opts.isGuest ?? false, settings: {} });
  for (const r of opts.appRoles ?? []) await store.insert("user_roles", { user_id: id, role: r });
  return { id, email: null, displayName: opts.displayName ?? id, isGuest: opts.isGuest ?? false, role: opts.role ?? "user", appRoles: opts.appRoles ?? [], settings: {} };
}
