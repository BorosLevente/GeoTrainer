import { z } from "zod";
import { readJson, route } from "@/lib/server/http";
import { requireViewer } from "@/lib/server/services/context";
import { createClient } from "@/lib/supabase/server";

/** Supabase mód: a vendég (anonim) fiók e-mail-címet kapott (updateUser) – a profil már nem vendég. Az adatok ugyanazon az azonosítón maradnak. */
export const POST = route(async (ctx, req) => {
  const v = requireViewer(ctx);
  const { displayName } = z.object({ displayName: z.string().trim().min(2).max(40) }).parse(await readJson(req));
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user || user.id !== v.id || user.is_anonymous) return { ok: false };
  await ctx.store.update("profiles", { id: v.id }, { is_guest: false, display_name: displayName });
  return { ok: true };
});
