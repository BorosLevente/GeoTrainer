import { route } from "@/lib/server/http";
import { leaveClass } from "@/lib/server/services/education";

export const POST = route(async (ctx, _req, p) => { await leaveClass(ctx, p.id); return { ok: true }; });
