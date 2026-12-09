import { z } from "zod";
import { readJson, route } from "@/lib/server/http";
import { setTeacherSelf } from "@/lib/server/services/insights";

export const POST = route(async (ctx, req) => { await setTeacherSelf(ctx, z.object({ enable: z.boolean() }).parse(await readJson(req)).enable); return { ok: true }; });
