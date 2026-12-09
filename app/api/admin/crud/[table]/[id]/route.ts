import { notFound } from "@/lib/server/errors";
import { readJson, route } from "@/lib/server/http";
import { adminDelete, adminUpdate, isAdminTable } from "@/lib/server/services/admin";

export const PUT = route(async (ctx, req, p) => { if (!isAdminTable(p.table)) throw notFound(); return adminUpdate(ctx, p.table, p.id, await readJson(req)); });
export const DELETE = route(async (ctx, _req, p) => { if (!isAdminTable(p.table)) throw notFound(); await adminDelete(ctx, p.table, p.id); return { ok: true }; });
