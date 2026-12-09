import { z } from "zod";
import { readJson, route } from "@/lib/server/http";
import { listReports, reportQuestion } from "@/lib/server/services/questions";

export const GET = route(async (ctx, req) => listReports(ctx, z.enum(["open", "resolved", "dismissed", "all"]).catch("open").parse(req.nextUrl.searchParams.get("status") ?? "open")));
export const POST = route(async (ctx, req) => reportQuestion(ctx, await readJson(req)), { limit: [10, 60_000] });
