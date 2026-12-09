import { readJson, route } from "@/lib/server/http";
import { getSettings, setSetting } from "@/lib/server/services/admin";
import { requireAdmin } from "@/lib/server/services/context";

export const GET = route(async (ctx) => { requireAdmin(ctx); return getSettings(ctx); });
export const POST = route(async (ctx, req) => { await setSetting(ctx, await readJson(req)); return getSettings(ctx); });
