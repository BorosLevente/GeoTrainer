import type { Role } from "@/types";
export const isRole = (v: unknown): v is Role => v === "user" || v === "admin";
export const canAccessAdmin = (role: unknown): boolean => role === "admin";
/** Egy felhasználó csak a saját adatait érheti el (az RLS ezt az adatbázisban is kikényszeríti). */
export const canReadUserData = (viewerId: string | null, ownerId: string): boolean => !!viewerId && viewerId === ownerId;
/** Az admin SEM kap automatikusan hozzáférést más felhasználó gyakorlási adataihoz (0004 migration). */
export const canReadPracticeData = (viewerId: string | null, _viewerRole: unknown, ownerId: string): boolean => canReadUserData(viewerId, ownerId);

/** A profilnak azon mezői, amelyeket a felhasználó kliensről módosíthat (az adatbázis oszlopszintű joga ugyanezt tükrözi). */
export const USER_EDITABLE_PROFILE_FIELDS = ["display_name"] as const;

/** Kiszűri a nem módosítható mezőket (role, id, …) egy profilfrissítésből – kliensoldali védőháló, a valódi védelem az adatbázisban van. */
export function sanitizeProfileUpdate(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of USER_EDITABLE_PROFILE_FIELDS) if (k in input) out[k] = input[k];
  return out;
}
