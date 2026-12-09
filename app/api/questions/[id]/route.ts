import { readJson, route } from "@/lib/server/http";
import { getQuestionDetail, saveQuestion } from "@/lib/server/services/questions";

export const GET = route(async (ctx, _req, p) => getQuestionDetail(ctx, p.id));
export const PUT = route(async (ctx, req, p) => saveQuestion(ctx, await readJson(req), p.id), { limit: [30, 60_000] });
