import { z } from "zod";
import { readJson, route } from "@/lib/server/http";
import { listQuestions, saveQuestion } from "@/lib/server/services/questions";

export const GET = route(async (ctx, req) => {
  const sp = req.nextUrl.searchParams;
  const f = z.object({ scope: z.enum(["mine", "moderation"]).default("mine"), status: z.enum(["all", "draft", "pending_review", "approved", "rejected", "archived"]).default("all"), q: z.string().max(100).optional() })
    .parse({ scope: sp.get("scope") ?? undefined, status: sp.get("status") ?? undefined, q: sp.get("q") ?? undefined });
  return listQuestions(ctx, f);
});
export const POST = route(async (ctx, req) => saveQuestion(ctx, await readJson(req)), { limit: [20, 60_000] });
