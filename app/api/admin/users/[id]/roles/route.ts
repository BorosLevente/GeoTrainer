import { readJson, route } from "@/lib/server/http";
import { setUserRole } from "@/lib/server/services/admin";

export const POST = route(async (ctx, req, p) => { await setUserRole(ctx, p.id, await readJson(req)); return { ok: true }; });
