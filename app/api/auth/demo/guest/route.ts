import { demoGuest } from "@/lib/server/auth/demo";
import { setDemoCookie } from "@/lib/server/auth/session";
import { isDemoMode } from "@/lib/server/config";
import { AppError } from "@/lib/server/errors";
import { route } from "@/lib/server/http";

export const POST = route(async (ctx) => {
  if (!isDemoMode()) throw new AppError(404, "Nem elérhető.");
  if (ctx.viewer) return { ok: true };
  const { token } = await demoGuest(ctx.store, ctx.now);
  await setDemoCookie(token);
  return { ok: true };
}, { limit: [5, 60_000] });
