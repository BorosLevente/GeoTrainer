import { route } from "@/lib/server/http";
import { exportClassCsv } from "@/lib/server/services/education";

export const GET = route(async (ctx, _req, p) => {
  const csv = await exportClassCsv(ctx, p.id);
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="osztaly-eredmenyek.csv"`, "cache-control": "no-store" } });
});
