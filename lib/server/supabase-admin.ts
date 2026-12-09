import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./config";

/**
 * Szerveroldali Supabase-kliens a SUPABASE_SERVICE_ROLE_KEY kulccsal (ADR-1).
 * Az egyetlen hely, ahol ez a kulcs használatban van; a "server-only" import miatt kliens-bundle-be nem kerülhet
 * (a tests/security.test.ts ezt statikusan is ellenőrzi). A jogosultságot a lib/server/services rétege ellenőrzi.
 */
let cached: ReturnType<typeof createClient> | null = null;
export function adminClient() {
  if (cached) return cached;
  const env = supabaseEnv();
  if (!env.complete) throw new Error("Supabase mód: hiányzó környezeti változók (docs/ENVIRONMENT_VARIABLES.md).");
  cached = createClient(env.url, env.service, { auth: { persistSession: false, autoRefreshToken: false } });
  return cached;
}
