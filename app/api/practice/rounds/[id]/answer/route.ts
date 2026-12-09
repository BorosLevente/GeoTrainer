import { readJson, route } from "@/lib/server/http";
import { submitAnswer } from "@/lib/server/services/practice";

export const POST = route(async (ctx, req, p) => submitAnswer(ctx, p.id, await readJson(req)), { limit: [120, 60_000] });
