import "server-only";
import path from "path";

/**
 * Futási mód és integrációk konfigurációja (csak szerveroldalon olvasható; a böngészőbe nem kerül titok).
 * Részletek: docs/ENVIRONMENT_VARIABLES.md
 */
export type DataMode = "demo" | "supabase";

const val = (k: string) => (process.env[k] ?? "").trim();
const placeholder = (v: string) => !v || /YOUR-|<|CHANGE_ME/i.test(v);

export function supabaseEnv() {
  const url = val("NEXT_PUBLIC_SUPABASE_URL"), anon = val("NEXT_PUBLIC_SUPABASE_ANON_KEY"), service = val("SUPABASE_SERVICE_ROLE_KEY");
  return {
    url, anon, service,
    complete: /^https?:\/\//.test(url) && !placeholder(url) && anon.length > 20 && !placeholder(anon) && service.length > 20 && !placeholder(service)
  };
}

export interface ModeInfo { mode: DataMode; error: string | null }

/** GEOTRAINER_DATA_MODE=demo|supabase felülírja az automatikus választást (alapból: Supabase, ha minden kulcs megvan). */
export function getModeInfo(): ModeInfo {
  const forced = val("GEOTRAINER_DATA_MODE");
  const sb = supabaseEnv();
  if (forced === "demo") return { mode: "demo", error: null };
  if (forced === "supabase" && !sb.complete) {
    return { mode: "supabase", error: "GEOTRAINER_DATA_MODE=supabase, de a NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY nincs (helyesen) beállítva." };
  }
  // Éles (Vercel) telepítésen a hiányzó Supabase-konfiguráció NEM eshet vissza csendben demo módra: a demo fiókok jelszavai nyilvánosak.
  if (!sb.complete && !forced && val("VERCEL") === "1") {
    return { mode: "supabase", error: "Hiányzó Supabase-konfiguráció ezen a telepítésen. Állítsd be a NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY változókat (docs/DEPLOYMENT_GUIDE.md)." };
  }
  return { mode: sb.complete ? "supabase" : "demo", error: null };
}
export const isDemoMode = () => getModeInfo().mode === "demo";

export const demoDbFile = () => path.resolve(/*turbopackIgnore: true*/ process.cwd(), val("GEOTRAINER_DEMO_DB") || ".data/demo-db.json");

export function mapsConfig() {
  const browserKey = val("NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY"), serverKey = val("GOOGLE_MAPS_SERVER_KEY");
  return { browserKey: placeholder(browserKey) ? "" : browserKey, serverKey: placeholder(serverKey) ? "" : serverKey };
}

export function aiConfig() {
  const key = val("ANTHROPIC_API_KEY");
  return { apiKey: placeholder(key) ? "" : key, model: val("GEOTRAINER_AI_MODEL") || "claude-opus-5-5" };
}

/** Mely OAuth-szolgáltatók gombjai jelenjenek meg (a titkokat a Supabase Dashboard tárolja, az alkalmazás nem). */
export function oauthProviders(): ("google" | "discord")[] {
  if (isDemoMode()) return [];
  const out: ("google" | "discord")[] = [];
  if (val("NEXT_PUBLIC_AUTH_GOOGLE_ENABLED") === "true") out.push("google");
  if (val("NEXT_PUBLIC_AUTH_DISCORD_ENABLED") === "true") out.push("discord");
  return out;
}

export const siteUrl = () => val("NEXT_PUBLIC_SITE_URL") || "http://localhost:3000";
