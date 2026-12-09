import { route } from "@/lib/server/http";
import { exportMyData } from "@/lib/server/services/insights";

export const GET = route(async (ctx) => {
  const data = await exportMyData(ctx);
  return new Response(JSON.stringify(data, null, 2), { headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="geotrainer-adataim.json"`, "cache-control": "no-store" } });
}, { limit: [5, 60_000] });
