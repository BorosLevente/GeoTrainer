import type { AppRole, ProfileRole, UserSettings } from "@/types/domain";

/** Phase 1 szerep-ellenőrzések (megőrizve). Az admin szerep a profiles.role-ban van és csak SQL-ből adható. */
export type Role = ProfileRole;
export const isRole = (v: unknown): v is Role => v === "user" || v === "admin";
export const canAccessAdmin = (role: unknown): boolean => role === "admin";
/** Egy felhasználó csak a saját adatait érheti el (az RLS ezt az adatbázisban is kikényszeríti). */
export const canReadUserData = (viewerId: string | null, ownerId: string): boolean => !!viewerId && viewerId === ownerId;
/** Az admin SEM kap automatikusan hozzáférést más felhasználó gyakorlási adataihoz (0004 migration). */
export const canReadPracticeData = (viewerId: string | null, _viewerRole: unknown, ownerId: string): boolean => canReadUserData(viewerId, ownerId);

export const USER_EDITABLE_PROFILE_FIELDS = ["display_name"] as const;
export function sanitizeProfileUpdate(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of USER_EDITABLE_PROFILE_FIELDS) if (k in input) out[k] = input[k];
  return out;
}

/** A bejelentkezett felhasználó (vendég is) szerveroldali képe. */
export interface Viewer {
  id: string; email: string | null; displayName: string; isGuest: boolean; role: ProfileRole; appRoles: AppRole[]; settings: UserSettings;
}
export const isAdmin = (v: Viewer | null | undefined): boolean => v?.role === "admin";
export const isModerator = (v: Viewer | null | undefined): boolean => !!v && (isAdmin(v) || v.appRoles.includes("moderator"));
/** Tanári funkciók: csak a teacher szerep (az admin sem kap automatikusan tanári jogot más osztályaihoz). */
export const isTeacher = (v: Viewer | null | undefined): boolean => !!v && v.appRoles.includes("teacher");
/** Kérdést csak regisztrált (nem vendég) felhasználó küldhet be. */
export const canSubmitQuestions = (v: Viewer | null | undefined): boolean => !!v && !v.isGuest;
