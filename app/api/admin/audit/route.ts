import { route } from "@/lib/server/http";
import { listAudit } from "@/lib/server/services/admin";

export const GET = route(async (ctx) => listAudit(ctx));
