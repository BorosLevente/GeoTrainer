/**
 * Adatbázis-/hálózati hibák magyar, felhasználóbarát üzenetre fordítása.
 * SOHA nem adja vissza a nyers adatbázis-hibaüzenetet (táblanevek, SQL, stack trace).
 * Kivétel: a saját `[geo] …` előtagú, szándékosan felhasználónak szánt RPC-validációs üzenetek.
 */
export interface DbErrorLike { message?: string; code?: string; status?: number; name?: string }

export type ErrorKind = "auth" | "forbidden" | "duplicate" | "reference" | "validation" | "network" | "unknown";

const GEO = /^\[geo\]\s*/;

export function classifyError(err: unknown): ErrorKind {
  if (!err) return "unknown";
  const e = err as DbErrorLike;
  const msg = (e.message ?? "").toLowerCase();
  if (e.status === 401 || e.code === "PGRST301" || e.code === "PGRST303" || msg.includes("jwt") || msg.includes("not authenticated") || msg.includes("refresh token")) return "auth";
  if (e.code === "42501" || e.status === 403 || msg.includes("row-level security") || msg.includes("permission denied")) return "forbidden";
  if (e.code === "23505") return "duplicate";
  if (e.code === "23503") return "reference";
  if (e.code === "23514" || e.code === "22P02" || e.code === "P0001") return "validation";
  if (e.name === "TypeError" && msg.includes("fetch") || msg.includes("failed to fetch") || msg.includes("networkerror") || msg.includes("network request failed")) return "network";
  return "unknown";
}

export function friendlyError(err: unknown, action = "A művelet"): string {
  const e = err as DbErrorLike | null;
  if (e?.message && GEO.test(e.message)) return e.message.replace(GEO, "");
  switch (classifyError(err)) {
    case "auth": return "A munkameneted lejárt. Jelentkezz be újra.";
    case "forbidden": return "Ehhez nincs jogosultságod.";
    case "duplicate": return "Ez az elem már létezik (egyedi érték ütközik).";
    case "reference": return "Az elem más rekordokhoz kapcsolódik, ezért nem hajtható végre a művelet.";
    case "validation": return "A megadott adatok érvénytelenek. Ellenőrizd az űrlapot.";
    case "network": return "Hálózati hiba. Ellenőrizd az internetkapcsolatot, és próbáld újra.";
    default: return `${action} nem sikerült. Próbáld újra később.`;
  }
}

export const isAuthError = (err: unknown): boolean => classifyError(err) === "auth";
