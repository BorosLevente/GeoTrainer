import "server-only";
import { cookies } from "next/headers";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import type { Viewer } from "@/lib/permissions";
import { getModeInfo } from "../config";
import { getStore } from "../store";
import { loadViewer, type Ctx } from "../services/context";
import { demoResolve, SESSION_DAYS } from "./demo";

export const DEMO_COOKIE = "gt_session";

export async function setDemoCookie(token: string) {
  (await cookies()).set(DEMO_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.GEOTRAINER_INSECURE_COOKIES !== "true", path: "/", maxAge: SESSION_DAYS * 86_400 });
}
export async function clearDemoCookie() { (await cookies()).delete(DEMO_COOKIE); }
export const demoToken = async () => (await cookies()).get(DEMO_COOKIE)?.value;

/** A bejelentkezett felhasználó (vendég is). A jogosultságok MINDIG az adatbázisból jönnek. */
export async function getViewer(): Promise<Viewer | null> {
  const store = getStore();
  if (getModeInfo().mode === "demo") {
    const s = await demoResolve(store, await demoToken(), new Date());
    return s ? loadViewer(store, s.userId, s.email) : null;
  }
  const sb = await createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  let viewer = await loadViewer(store, user.id, user.email ?? null);
  if (!viewer) {
    // a handle_new_user trigger hiánya/késése esetére
    await store.upsert("profiles", { id: user.id, display_name: (user.user_metadata?.display_name as string) || user.email?.split("@")[0] || "Vendég", is_guest: !!user.is_anonymous }, ["id"], { ignoreDuplicates: true });
    viewer = await loadViewer(store, user.id, user.email ?? null);
  }
  return viewer;
}

export async function getCtx(): Promise<Ctx> {
  return { store: getStore(), viewer: await getViewer(), now: new Date() };
}
