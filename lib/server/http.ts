import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { getCtx } from "./auth/session";
import { AppError, badRequest, notFound, toResponse } from "./errors";
import { rateLimit } from "./rate-limit";
import type { Ctx } from "./services/context";

type Params = Record<string, string>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Handler = (ctx: Ctx, req: NextRequest, params: Params) => Promise<unknown>;

/**
 * Egységes route-handler: munkamenet-környezet, CSRF-védelem (módosító kérésnél azonos eredet + JSON), opcionális
 * rate limit, és hibák magyar, belső részletektől mentes JSON-válasszá alakítása.
 */
export function route(fn: Handler, opts: { limit?: [number, number] } = {}) {
  return async (req: NextRequest, { params: paramsPromise }: { params: Promise<Params> }) => {
    try {
      const params: Params = (await paramsPromise) ?? {};
      // útvonal-azonosítók: csak UUID (különben 404; így az adatbázis sosem kap formátumhibás azonosítót)
      for (const k of ["id", "userId"]) if (params[k] !== undefined && !UUID.test(params[k])) throw notFound();
      if (req.method !== "GET" && req.method !== "HEAD") {
        const origin = req.headers.get("origin");
        if (origin && origin !== req.nextUrl.origin) throw new AppError(403, "Érvénytelen kérés-eredet.", "bad_origin");
        const ct = req.headers.get("content-type") ?? "";
        if (req.headers.get("content-length") !== "0" && ct && !ct.includes("application/json")) throw badRequest("A kérés formátuma JSON kell legyen.");
      }
      const ctx = await getCtx();
      if (opts.limit) {
        const who = ctx.viewer?.id ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
        rateLimit(`${req.nextUrl.pathname}:${who}`, opts.limit[0], opts.limit[1]);
      }
      const out = await fn(ctx, req, params);
      if (out instanceof Response) return out;
      return NextResponse.json(out ?? { ok: true });
    } catch (e) {
      return toResponse(e);
    }
  };
}

export async function readJson(req: NextRequest): Promise<unknown> {
  try { return await req.json(); } catch { throw badRequest("Érvénytelen kérés (JSON)."); }
}
