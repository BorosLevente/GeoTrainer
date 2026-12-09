import { readJson, route } from "@/lib/server/http";
import { joinClass } from "@/lib/server/services/education";

export const POST = route(async (ctx, req) => joinClass(ctx, await readJson(req)), { limit: [10, 60_000] });
