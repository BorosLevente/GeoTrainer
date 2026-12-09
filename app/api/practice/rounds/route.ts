import { readJson, route } from "@/lib/server/http";
import { mapsAvailable } from "@/lib/server/maps/streetview";
import { createRound } from "@/lib/server/services/practice";

export const POST = route(async (ctx, req) => createRound(ctx, await readJson(req), { mapsAvailable: mapsAvailable() }), { limit: [30, 60_000] });
