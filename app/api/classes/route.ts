import { readJson, route } from "@/lib/server/http";
import { createClass, listClasses } from "@/lib/server/services/education";

export const GET = route(async (ctx) => listClasses(ctx));
export const POST = route(async (ctx, req) => createClass(ctx, await readJson(req)), { limit: [10, 60_000] });
