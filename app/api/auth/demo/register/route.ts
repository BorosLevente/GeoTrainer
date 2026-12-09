import { demoRegister } from "@/lib/server/auth/demo";
import { setDemoCookie } from "@/lib/server/auth/session";
import { isDemoMode } from "@/lib/server/config";
import { AppError } from "@/lib/server/errors";
import { readJson, route } from "@/lib/server/http";

export const POST = route(async (ctx, req) => {
  if (!isDemoMode()) throw new AppError(404, "Nem elérhető.");
  const guestId = ctx.viewer?.isGuest ? ctx.viewer.id : null;
  const r = await demoRegister(ctx.store, await readJson(req), ctx.now, guestId);
  await setDemoCookie(r.token);
  return { ok: true, transferred: r.transferred };
}, { limit: [5, 60_000] });
