import { readJson, route } from "@/lib/server/http";
import { createAssignment } from "@/lib/server/services/education";

export const POST = route(async (ctx, req, p) => createAssignment(ctx, p.id, await readJson(req)), { limit: [20, 60_000] });
