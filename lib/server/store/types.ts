import type { TableName, TableRows } from "@/types/domain";

/**
 * Táblaszintű adattároló felület. Két megvalósítása van:
 *  - MemoryStore / FileStore: helyi demo mód és egységtesztek (a Postgres-séma kulcsait, egyediségét és FK-szabályait utánozza);
 *  - SupabaseStore: valódi Supabase/PostgREST (szerveroldalon, service_role kulccsal – lásd ADR-1).
 * A domain-logika (lib/server/services) csak ezt a felületet ismeri, így mindkét módban ugyanaz a kód fut.
 */
export type Primitive = string | number | boolean | null;
export interface Cond {
  eq?: Primitive; neq?: Primitive; gt?: string | number; gte?: string | number; lt?: string | number; lte?: string | number;
  in?: Primitive[]; isNull?: boolean;
  /** Tömb-oszlop tartalmazza az értéket (PostgREST: cs). */
  contains?: string;
}
export type Where = Record<string, Primitive | Cond | undefined>;
export interface ListOptions { where?: Where; order?: { col: string; asc?: boolean }[]; limit?: number }

export type Row<T extends TableName> = TableRows[T];
export type NewRow<T extends TableName> = Partial<TableRows[T]>;

export interface DataStore {
  readonly kind: "memory" | "file" | "supabase";
  list<T extends TableName>(table: T, opts?: ListOptions): Promise<Row<T>[]>;
  first<T extends TableName>(table: T, where: Where): Promise<Row<T> | null>;
  insert<T extends TableName>(table: T, rows: NewRow<T> | NewRow<T>[]): Promise<Row<T>[]>;
  update<T extends TableName>(table: T, where: Where, patch: NewRow<T>): Promise<Row<T>[]>;
  /** Beszúrás vagy (a megadott egyedi kulcs ütközésekor) frissítés. ignoreDuplicates esetén ütközéskor nem ír. */
  upsert<T extends TableName>(table: T, rows: NewRow<T> | NewRow<T>[], onConflict: string[], opts?: { ignoreDuplicates?: boolean }): Promise<Row<T>[]>;
  remove<T extends TableName>(table: T, where: Where): Promise<number>;
  count<T extends TableName>(table: T, where?: Where): Promise<number>;
}

/** Adatbázis-hiba Postgres-kóddal (23505 egyedi kulcs, 23503 hivatkozás, 23514 check, 42501 jogosultság). */
export class DbError extends Error {
  constructor(message: string, public code?: string) { super(message); this.name = "DbError"; }
}
