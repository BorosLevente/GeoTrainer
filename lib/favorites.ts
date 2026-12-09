import { friendlyError } from "@/lib/errors";

/** Minimális, tesztelhetően mockolható Supabase-felület a kedvencekhez. */
export interface FavoritesClient {
  from(table: "favorites"): {
    insert(row: { user_id: string; clue_id: string }): PromiseLike<{ error: any }>;
    delete(): { eq(col: string, val: string): { eq(col: string, val: string): PromiseLike<{ error: any }> } };
    upsert?: (row: { user_id: string; clue_id: string }, opts: { onConflict: string; ignoreDuplicates: boolean }) => PromiseLike<{ error: any }>;
  };
}

export type FavResult = { ok: true; isFavorite: boolean } | { ok: false; error: string };

/** Hozzáadás: duplikáció (már kedvenc) nem hiba, az eredmény ugyanaz. */
export async function addFavorite(sb: FavoritesClient, userId: string, clueId: string): Promise<FavResult> {
  const { error } = await sb.from("favorites").insert({ user_id: userId, clue_id: clueId });
  if (error && error.code !== "23505") return { ok: false, error: friendlyError(error, "A kedvencekhez adás") };
  return { ok: true, isFavorite: true };
}

export async function removeFavorite(sb: FavoritesClient, userId: string, clueId: string): Promise<FavResult> {
  const { error } = await sb.from("favorites").delete().eq("user_id", userId).eq("clue_id", clueId);
  if (error) return { ok: false, error: friendlyError(error, "Az eltávolítás") };
  return { ok: true, isFavorite: false };
}

/** A kliens csak akkor vált állapotot, ha az adatbázis elfogadta (ezt hívja a FavoriteButton). */
export const setFavorite = (sb: FavoritesClient, userId: string, clueId: string, want: boolean): Promise<FavResult> =>
  want ? addFavorite(sb, userId, clueId) : removeFavorite(sb, userId, clueId);
