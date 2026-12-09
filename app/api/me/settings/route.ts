import { readJson, route } from "@/lib/server/http";
import { updateSettings } from "@/lib/server/services/insights";

export const POST = route(async (ctx, req) => updateSettings(ctx, await readJson(req)), { limit: [30, 60_000] });
