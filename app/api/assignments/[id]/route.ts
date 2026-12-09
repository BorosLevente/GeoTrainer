import { route } from "@/lib/server/http";
import { deleteAssignment } from "@/lib/server/services/education";

export const DELETE = route(async (ctx, _req, p) => { await deleteAssignment(ctx, p.id); return { ok: true }; });
