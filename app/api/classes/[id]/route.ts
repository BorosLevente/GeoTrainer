import { readJson, route } from "@/lib/server/http";
import { classDetail, deleteClass, updateClass } from "@/lib/server/services/education";

export const GET = route(async (ctx, _req, p) => classDetail(ctx, p.id));
export const PATCH = route(async (ctx, req, p) => { await updateClass(ctx, p.id, await readJson(req)); return { ok: true }; });
export const DELETE = route(async (ctx, _req, p) => { await deleteClass(ctx, p.id); return { ok: true }; });
