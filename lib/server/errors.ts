import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DbError } from "./store/types";

/** Felhasználónak szóló (magyar) hiba HTTP-státusszal. Belső részleteket nem tartalmaz. */
export class AppError extends Error {
  constructor(public status: number, message: string, public code = "error", public details?: unknown) { super(message); this.name = "AppError"; }
}
export const unauthorized = () => new AppError(401, "Ehhez be kell jelentkezned.", "unauthorized");
export const forbidden = (msg = "Ehhez nincs jogosultságod.") => new AppError(403, msg, "forbidden");
export const notFound = (msg = "A keresett elem nem található.") => new AppError(404, msg, "not_found");
export const badRequest = (msg: string, details?: unknown) => new AppError(400, msg, "bad_request", details);

/** Route handlerek egységes hibakezelése: AppError → üzenet; zod → mezőhibák; minden más → általános üzenet (naplózva). */
export function toResponse(e: unknown): NextResponse {
  // A Next.js vezérlő „hibáit” (dinamikus renderelés jelzése, redirect, notFound) tovább kell engedni, nem 500-zá alakítani.
  const digest = (e as { digest?: unknown } | null)?.digest;
  if (typeof digest === "string" && (digest === "DYNAMIC_SERVER_USAGE" || digest.startsWith("NEXT_"))) throw e;
  if (e instanceof AppError) return NextResponse.json({ error: e.message, code: e.code, details: e.details }, { status: e.status });
  if (e instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const i of e.issues) { const k = i.path.join(".") || "_"; if (!fields[k]) fields[k] = i.message; }
    return NextResponse.json({ error: "A megadott adatok érvénytelenek.", code: "validation", details: fields }, { status: 400 });
  }
  if (e instanceof DbError && e.code === "23505") return NextResponse.json({ error: "Ez az elem már létezik.", code: "duplicate" }, { status: 409 });
  if (e instanceof DbError && e.code === "23503") return NextResponse.json({ error: "Hivatkozott elem nem létezik, vagy más rekord hivatkozik rá.", code: "reference" }, { status: 409 });
  console.error("[geotrainer] váratlan hiba:", e);
  return NextResponse.json({ error: "Váratlan hiba történt. Próbáld újra később.", code: "internal" }, { status: 500 });
}
