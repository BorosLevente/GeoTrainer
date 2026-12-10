import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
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

/**
 * A bejelentkezett felhasználó (vendég is). A jogosultságok MINDIG az adatbázisból jönnek.
 * Kérésenként egyszer fut (React cache): a layout és az oldal ugyanazt az eredményt kapja.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const store = getStore();
  if (getModeInfo().mode === "demo") {
    const s = await demoResolve(store, await demoToken(), new Date());
    return s ? loadViewer(store, s.userId, s.email) : null;
  }
  const sb = await createSupabaseServerClient();
  // getClaims: a munkamenet-token aláírását helyben ellenőrzi a projekt nyilvános kulcsával (ES256, JWKS gyorsítótárazva),
  // így nem kell minden oldalbetöltéskor az Auth-szerverhez fordulni. Lejárt tokennél előbb frissít.
  const { data } = await sb.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const email = typeof claims.email === "string" && claims.email ? claims.email : null;
  let viewer = await loadViewer(store, claims.sub, email);
  if (!viewer) {
    // a handle_new_user trigger hiánya/késése esetére
    const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;
    await store.upsert("profiles", { id: claims.sub, display_name: (meta.display_name as string) || email?.split("@")[0] || "Vendég", is_guest: !!claims.is_anonymous }, ["id"], { ignoreDuplicates: true });
    viewer = await loadViewer(store, claims.sub, email);
  }
  return viewer;
});

export async function getCtx(): Promise<Ctx> {
  return { store: getStore(), viewer: await getViewer(), now: new Date() };
}
