import { route } from "@/lib/server/http";
import { listUsers } from "@/lib/server/services/admin";

export const GET = route(async (ctx) => listUsers(ctx));
