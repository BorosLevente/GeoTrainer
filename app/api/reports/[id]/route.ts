import { readJson, route } from "@/lib/server/http";
import { resolveReport } from "@/lib/server/services/questions";

export const POST = route(async (ctx, req, p) => resolveReport(ctx, p.id, await readJson(req)));
