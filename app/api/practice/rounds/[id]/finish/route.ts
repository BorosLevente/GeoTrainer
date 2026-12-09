import { route } from "@/lib/server/http";
import { finishRound } from "@/lib/server/services/practice";

export const POST = route(async (ctx, _req, p) => finishRound(ctx, p.id));
