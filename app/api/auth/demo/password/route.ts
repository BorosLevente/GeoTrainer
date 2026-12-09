import { z } from "zod";
import { demoChangePassword } from "@/lib/server/auth/demo";
import { isDemoMode } from "@/lib/server/config";
import { AppError } from "@/lib/server/errors";
import { readJson, route } from "@/lib/server/http";
import { requireRegistered } from "@/lib/server/services/context";

export const POST = route(async (ctx, req) => {
  if (!isDemoMode()) throw new AppError(404, "Nem elérhető.");
  const v = requireRegistered(ctx);
  const b = z.object({ current: z.string().min(1), next: z.string().min(8, "Legalább 8 karakter") }).parse(await readJson(req));
  await demoChangePassword(ctx.store, v.id, b.current, b.next);
  return { ok: true };
}, { limit: [5, 60_000] });
