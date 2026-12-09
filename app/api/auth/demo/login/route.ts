import { demoLogin } from "@/lib/server/auth/demo";
import { setDemoCookie } from "@/lib/server/auth/session";
import { isDemoMode } from "@/lib/server/config";
import { AppError } from "@/lib/server/errors";
import { readJson, route } from "@/lib/server/http";

export const POST = route(async (ctx, req) => {
  if (!isDemoMode()) throw new AppError(404, "Nem elérhető.");
  const { token } = await demoLogin(ctx.store, await readJson(req), ctx.now);
  await setDemoCookie(token);
  return { ok: true };
}, { limit: [10, 60_000] });
