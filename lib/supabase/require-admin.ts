import { createClient } from "@/lib/supabase/server";
import { canAccessAdmin } from "@/lib/permissions";

export type AdminCheck = { status: "anonymous" } | { status: "forbidden" } | { status: "error" } | { status: "admin"; userId: string };

/**
 * Szerveroldali adminellenőrzés: a szerepkört az adatbázisból (RLS alatt, a felhasználó saját tokenjével) olvassa,
 * nem a kliens állapotából. Az admin írásokat az RLS/RPC az adatbázisban ismét ellenőrzi.
 */
export async function checkAdmin(): Promise<AdminCheck> {
  const sb = createClient();
  const { data: { user }, error: ue } = await sb.auth.getUser();
  if (ue || !user) return { status: "anonymous" };
  const { data, error } = await sb.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (error) return { status: "error" };
  return canAccessAdmin(data?.role) ? { status: "admin", userId: user.id } : { status: "forbidden" };
}
