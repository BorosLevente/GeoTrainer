import { z } from "zod";
import { readJson, route } from "@/lib/server/http";
import { useHint } from "@/lib/server/services/practice";

export const POST = route(async (ctx, req, p) => useHint(ctx, p.id, z.object({ index: z.number().int().min(0) }).parse(await readJson(req)).index));
