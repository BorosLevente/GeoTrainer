import { notFound } from "../errors";
import { requireViewer, type Ctx } from "./context";

/** Kedvenc tananyagok. Idempotens: a duplikált hozzáadás nem hiba (Phase 1 viselkedés megőrizve). */
export async function setFavorite(ctx: Ctx, clueId: string, want: boolean): Promise<{ isFavorite: boolean }> {
  const v = requireViewer(ctx);
  if (!(await ctx.store.first("clues", { id: clueId }))) throw notFound("A tananyag nem található.");
  if (want) await ctx.store.upsert("favorites", { user_id: v.id, clue_id: clueId, created_at: ctx.now.toISOString() }, ["user_id", "clue_id"], { ignoreDuplicates: true });
  else await ctx.store.remove("favorites", { user_id: v.id, clue_id: clueId });
  return { isFavorite: want };
}
export async function favoriteIds(ctx: Ctx): Promise<Set<string>> {
  if (!ctx.viewer) return new Set();
  return new Set((await ctx.store.list("favorites", { where: { user_id: ctx.viewer.id } })).map((f) => f.clue_id));
}
