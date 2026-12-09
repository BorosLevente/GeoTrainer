import type { TableName } from "@/types/domain";
import { DbError, type Cond, type DataStore, type ListOptions, type NewRow, type Row, type Where } from "./types";

/** A Supabase JS kliens azon része, amit használunk (tesztben mockolható). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a PostgREST lánc-típusa táblánként generált; itt szándékosan laza
type Query = any;
export interface PostgrestLike { from(table: string): Query }

const PAGE = 1000; // a PostgREST alapértelmezett max-rows értéke

const isCond = (v: unknown): v is Cond => typeof v === "object" && v !== null && !Array.isArray(v);

export function applyWhere(q: Query, where?: Where): Query {
  if (!where) return q;
  for (const [col, w] of Object.entries(where)) {
    if (w === undefined) continue;
    if (!isCond(w)) { q = w === null ? q.is(col, null) : q.eq(col, w); continue; }
    if ("eq" in w) q = w.eq === null ? q.is(col, null) : q.eq(col, w.eq);
    if ("neq" in w) q = q.neq(col, w.neq);
    if (w.gt !== undefined) q = q.gt(col, w.gt);
    if (w.gte !== undefined) q = q.gte(col, w.gte);
    if (w.lt !== undefined) q = q.lt(col, w.lt);
    if (w.lte !== undefined) q = q.lte(col, w.lte);
    if (w.in !== undefined) q = q.in(col, w.in);
    if (w.isNull !== undefined) q = w.isNull ? q.is(col, null) : q.not(col, "is", null);
    if (w.contains !== undefined) q = q.contains(col, [w.contains]);
  }
  return q;
}

function check<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) throw new DbError(res.error.message, res.error.code);
  return res.data;
}

/**
 * Supabase/PostgREST tároló. SZERVEROLDALI használatra, service_role kulccsal készült klienssel
 * (lib/server/supabase-admin.ts) – a jogosultságot a domain-szolgáltatások ellenőrzik (ADR-1).
 */
export class SupabaseStore implements DataStore {
  readonly kind = "supabase" as const;
  constructor(private sb: PostgrestLike) {}

  async list<T extends TableName>(table: T, opts: ListOptions = {}): Promise<Row<T>[]> {
    const out: Row<T>[] = [];
    const want = opts.limit ?? Infinity;
    for (let from = 0; out.length < want; from += PAGE) {
      let q = applyWhere(this.sb.from(table).select("*"), opts.where);
      for (const o of opts.order ?? []) q = q.order(o.col, { ascending: o.asc !== false });
      const to = Math.min(from + PAGE, from + (want - out.length)) - 1;
      const page = check<Row<T>[]>(await q.range(from, to)) ?? [];
      out.push(...page);
      if (page.length < to - from + 1) break;
    }
    return out;
  }

  async first<T extends TableName>(table: T, where: Where): Promise<Row<T> | null> {
    const rows = await this.list(table, { where, limit: 1 });
    return rows[0] ?? null;
  }

  async count<T extends TableName>(table: T, where?: Where): Promise<number> {
    const res = await applyWhere(this.sb.from(table).select("*", { count: "exact", head: true }), where);
    if (res.error) throw new DbError(res.error.message, res.error.code);
    return res.count ?? 0;
  }

  async insert<T extends TableName>(table: T, rows: NewRow<T> | NewRow<T>[]): Promise<Row<T>[]> {
    return check<Row<T>[]>(await this.sb.from(table).insert(rows).select("*")) ?? [];
  }

  async update<T extends TableName>(table: T, where: Where, patch: NewRow<T>): Promise<Row<T>[]> {
    if (!where || !Object.keys(where).length) throw new DbError("update without filter is not allowed", "42501");
    return check<Row<T>[]>(await applyWhere(this.sb.from(table).update(patch), where).select("*")) ?? [];
  }

  async upsert<T extends TableName>(table: T, rows: NewRow<T> | NewRow<T>[], onConflict: string[], opts: { ignoreDuplicates?: boolean } = {}): Promise<Row<T>[]> {
    return check<Row<T>[]>(await this.sb.from(table).upsert(rows, { onConflict: onConflict.join(","), ignoreDuplicates: !!opts.ignoreDuplicates }).select("*")) ?? [];
  }

  async remove<T extends TableName>(table: T, where: Where): Promise<number> {
    if (!where || !Object.keys(where).length) throw new DbError("delete without filter is not allowed", "42501");
    const data = check<unknown[]>(await applyWhere(this.sb.from(table).delete(), where).select("*"));
    return data?.length ?? 0;
  }
}
