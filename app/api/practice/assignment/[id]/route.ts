import { route } from "@/lib/server/http";
import { mapsAvailable } from "@/lib/server/maps/streetview";
import { createRound } from "@/lib/server/services/practice";

export const POST = route(async (ctx, _req, p) => createRound(ctx, { mode: "clue" }, { mapsAvailable: mapsAvailable(), assignmentId: p.id }), { limit: [30, 60_000] });
