import { route } from "@/lib/server/http";
import { getRound } from "@/lib/server/services/practice";

export const GET = route(async (ctx, _req, p) => getRound(ctx, p.id));
