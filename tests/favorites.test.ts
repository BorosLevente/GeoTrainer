import { describe, it, expect } from "vitest";
import { addFavorite, removeFavorite, setFavorite, type FavoritesClient } from "@/lib/favorites";

/** In-memory favorites tábla az RLS „saját sor” szabályának utánzásával. */
function fakeFavs(currentUser: string, opts: { fail?: any } = {}) {
  const rows = new Set<string>(); // "user:clue"
  const client: FavoritesClient = {
    from: () => ({
      insert: async (r) => { if (opts.fail) return { error: opts.fail }; if (r.user_id !== currentUser) return { error: { code: "42501", message: "rls" } }; const k = `${r.user_id}:${r.clue_id}`; if (rows.has(k)) return { error: { code: "23505", message: "dup" } }; rows.add(k); return { error: null }; },
      delete: () => ({ eq: (_c1: string, u: string) => ({ eq: async (_c2: string, c: string) => { if (opts.fail) return { error: opts.fail }; if (u === currentUser) rows.delete(`${u}:${c}`); return { error: null }; } }) })
    })
  };
  return { rows, client };
}

describe("kedvencek", () => {
  it("hozzáadás és eltávolítás", async () => {
    const { rows, client } = fakeFavs("u1");
    expect(await addFavorite(client, "u1", "c1")).toEqual({ ok: true, isFavorite: true }); expect(rows.has("u1:c1")).toBe(true);
    expect(await removeFavorite(client, "u1", "c1")).toEqual({ ok: true, isFavorite: false }); expect(rows.size).toBe(0);
  });
  it("kétszeri hozzáadás nem hiba és nem duplikál", async () => {
    const { rows, client } = fakeFavs("u1");
    await addFavorite(client, "u1", "c1"); const r = await addFavorite(client, "u1", "c1");
    expect(r).toEqual({ ok: true, isFavorite: true }); expect(rows.size).toBe(1);
  });
  it("más felhasználó nevében nem lehet kedvencet felvenni (RLS-utánzat), és a hiba magyar", async () => {
    const { rows, client } = fakeFavs("u1");
    const r = await addFavorite(client, "u2", "c1");
    expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toBe("Ehhez nincs jogosultságod."); expect(rows.size).toBe(0);
  });
  it("más felhasználó kedvencét nem törli", async () => {
    const { rows, client } = fakeFavs("u1"); rows.add("u2:c1");
    await removeFavorite(client, "u2", "c1"); expect(rows.has("u2:c1")).toBe(true);
  });
  it("adatbázis-hibánál az állapot NEM vált (a UI nem hazudik)", async () => {
    const { client } = fakeFavs("u1", { fail: { code: "XX000", message: "internal" } });
    const r = await setFavorite(client, "u1", "c1", true);
    expect(r.ok).toBe(false); if (!r.ok) expect(r.error).not.toMatch(/internal/);
  });
});
