import { z } from "zod";
import { clearDemoCookie } from "@/lib/server/auth/session";
import { isDemoMode } from "@/lib/server/config";
import { badRequest } from "@/lib/server/errors";
import { readJson, route } from "@/lib/server/http";
import { requireViewer } from "@/lib/server/services/context";
import { adminClient } from "@/lib/server/supabase-admin";
import { createClient } from "@/lib/supabase/server";

/** Fióktörlés: a profil és minden hozzá kötött gyakorlási adat törlődik (FK cascade). A beküldött kérdések megmaradnak szerző nélkül. */
export const POST = route(async (ctx, req) => {
  const v = requireViewer(ctx);
  const { confirm } = z.object({ confirm: z.string() }).parse(await readJson(req));
  if (confirm.trim().toUpperCase() !== "TÖRLÉS") throw badRequest("A megerősítéshez írd be: TÖRLÉS");
  if (isDemoMode()) {
    await ctx.store.remove("demo_accounts", { id: v.id });
    await ctx.store.remove("profiles", { id: v.id });
    await clearDemoCookie();
  } else {
    const { error } = await adminClient().auth.admin.deleteUser(v.id);
    if (error) throw error;
    await (await createClient()).auth.signOut();
  }
  return { ok: true };
}, { limit: [3, 60_000] });
