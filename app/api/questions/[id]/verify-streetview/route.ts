import { route } from "@/lib/server/http";
import { streetViewProvider } from "@/lib/server/maps/streetview";
import { verifyStreetView } from "@/lib/server/services/questions";

export const POST = route(async (ctx, _req, p) => verifyStreetView(ctx, p.id, streetViewProvider()), { limit: [20, 60_000] });
