import { z } from "zod";
import { readJson, route } from "@/lib/server/http";
import { setFavorite } from "@/lib/server/services/favorites";

export const POST = route(async (ctx, req) => {
  const b = z.object({ clueId: z.string().uuid(), favorite: z.boolean() }).parse(await readJson(req));
  return setFavorite(ctx, b.clueId, b.favorite);
}, { limit: [60, 60_000] });
