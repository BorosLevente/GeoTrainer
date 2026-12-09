import { readJson, route } from "@/lib/server/http";
import { transitionQuestion } from "@/lib/server/services/questions";

export const POST = route(async (ctx, req, p) => transitionQuestion(ctx, p.id, await readJson(req)), { limit: [60, 60_000] });
