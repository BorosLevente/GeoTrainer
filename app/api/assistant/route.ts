import { askAssistant } from "@/lib/server/ai/assistant";
import { readJson, route } from "@/lib/server/http";

export const POST = route(async (ctx, req) => askAssistant(ctx, await readJson(req)), { limit: [10, 60_000] });
