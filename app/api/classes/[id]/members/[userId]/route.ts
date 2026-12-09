import { route } from "@/lib/server/http";
import { removeMember } from "@/lib/server/services/education";

export const DELETE = route(async (ctx, _req, p) => { await removeMember(ctx, p.id, p.userId); return { ok: true }; });
