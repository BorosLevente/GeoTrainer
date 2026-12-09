"use client";

/** Egységes JSON-kliens az /api útvonalakhoz. A szerver már magyar, belső részletektől mentes hibaüzenetet ad. */
export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) { super(message); }
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: init.body === undefined ? undefined : { "content-type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      credentials: "same-origin",
      cache: "no-store"
    });
  } catch {
    throw new ApiError(0, "Nincs kapcsolat a szerverrel. Ellenőrizd az internetkapcsolatot, majd próbáld újra.");
  }
  const data = await res.json().catch(() => null) as (T & { error?: string; code?: string; details?: Record<string, string> }) | null;
  if (!res.ok) {
    const detail = data?.code === "validation" && data.details ? Object.values(data.details)[0] : null;
    throw new ApiError(res.status, detail ? `${data?.error} (${detail})` : data?.error ?? "Váratlan hiba történt. Próbáld újra.", data?.code);
  }
  return data as T;
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Váratlan hiba történt.");
