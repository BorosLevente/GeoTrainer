import { notFound } from "@/lib/server/errors";
import { readJson, route } from "@/lib/server/http";
import { adminCreate, adminList, isAdminTable } from "@/lib/server/services/admin";

export const GET = route(async (ctx, _req, p) => { if (!isAdminTable(p.table)) throw notFound(); return adminList(ctx, p.table); });
export const POST = route(async (ctx, req, p) => { if (!isAdminTable(p.table)) throw notFound(); return adminCreate(ctx, p.table, await readJson(req)); });
