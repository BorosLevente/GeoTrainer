import type { TableName } from "@/types/domain";
import { FOREIGN_KEYS, TABLES } from "./schema";
import { DbError, type Cond, type DataStore, type ListOptions, type NewRow, type Primitive, type Row, type Where } from "./types";

type AnyRow = Record<string, unknown>;
export type Snapshot = Partial<Record<TableName, AnyRow[]>>;

const clone = <T>(v: T): T => (v === undefined ? v : structuredClone(v));
const isCond = (v: unknown): v is Cond => typeof v === "object" && v !== null && !Array.isArray(v);

function cmp(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1; // NULLS LAST (Postgres asc alapértelmezés)
  if (b === null || b === undefined) return -1;
  return (a as string | number) < (b as string | number) ? -1 : 1;
}

export function matches(row: AnyRow, where: Where | undefined): boolean {
  if (!where) return true;
  for (const [col, w] of Object.entries(where)) {
    if (w === undefined) continue;
    const v = row[col];
    if (!isCond(w)) {
      if (w === null ? v !== null && v !== undefined : v !== w) return false;
      continue;
    }
    if ("eq" in w && v !== w.eq) return false;
    if ("neq" in w && (v === w.neq || v === null || v === undefined)) return false;
    if (w.gt !== undefined && !(v !== null && v !== undefined && (v as string | number) > w.gt)) return false;
    if (w.gte !== undefined && !(v !== null && v !== undefined && (v as string | number) >= w.gte)) return false;
    if (w.lt !== undefined && !(v !== null && v !== undefined && (v as string | number) < w.lt)) return false;
    if (w.lte !== undefined && !(v !== null && v !== undefined && (v as string | number) <= w.lte)) return false;
    if (w.in !== undefined && !w.in.includes(v as Primitive)) return false;
    if (w.isNull !== undefined && (v === null || v === undefined) !== w.isNull) return false;
    if (w.contains !== undefined && !(Array.isArray(v) && v.includes(w.contains))) return false;
  }
  return true;
}

/**
 * Memóriabeli tároló a Postgres-séma szabályaival: elsődleges/egyedi kulcs (23505), idegen kulcs (23503),
 * ON DELETE CASCADE / SET NULL. Minden olvasás/írás mély másolatot ad vissza (nincs véletlen közös referencia).
 */
export class MemoryStore implements DataStore {
  readonly kind: "memory" | "file" = "memory";
  protected data: Record<string, AnyRow[]> = {};

  constructor(snapshot?: Snapshot) {
    for (const t of Object.keys(TABLES)) this.data[t] = [];
    if (snapshot) for (const [t, rows] of Object.entries(snapshot)) this.data[t] = clone(rows ?? []);
  }

  snapshot(): Snapshot { return clone(this.data) as Snapshot; }
  /** Írás után hívódik (FileStore itt ment lemezre). */
  protected changed(): void { /* memóriában nincs teendő */ }

  private rows(t: TableName): AnyRow[] { return (this.data[t] ??= []); }

  async list<T extends TableName>(table: T, opts: ListOptions = {}): Promise<Row<T>[]> {
    let out = this.rows(table).filter((r) => matches(r, opts.where));
    if (opts.order?.length) {
      out = [...out].sort((a, b) => {
        for (const o of opts.order!) { const c = cmp(a[o.col], b[o.col]); if (c) return o.asc === false ? -c : c; }
        return 0;
      });
    }
    if (opts.limit !== undefined) out = out.slice(0, opts.limit);
    return clone(out) as unknown as Row<T>[];
  }

  async first<T extends TableName>(table: T, where: Where): Promise<Row<T> | null> {
    const r = this.rows(table).find((x) => matches(x, where));
    return r ? (clone(r) as unknown as Row<T>) : null;
  }

  async count<T extends TableName>(table: T, where?: Where): Promise<number> {
    return this.rows(table).filter((r) => matches(r, where)).length;
  }

  private keyCols(t: TableName): string[][] { const s = TABLES[t]; return [s.key, ...(s.unique ?? [])]; }

  private conflict(t: TableName, row: AnyRow, cols: string[], except?: AnyRow): AnyRow | undefined {
    if (cols.some((c) => row[c] === null || row[c] === undefined)) return undefined; // NULL nem ütközik
    return this.rows(t).find((r) => r !== except && cols.every((c) => r[c] === row[c]));
  }

  private checkRow(t: TableName, row: AnyRow, except?: AnyRow): void {
    for (const cols of this.keyCols(t)) {
      if (this.conflict(t, row, cols, except)) throw new DbError(`duplicate key value violates unique constraint on ${t}(${cols.join(",")})`, "23505");
    }
    for (const f of FOREIGN_KEYS) {
      if (f.child !== t || t === "profiles") continue; // a vendégprofilnak nincs demo-fiókja
      const v = row[f.col];
      if (v === null || v === undefined) continue;
      if (!this.rows(f.parent).some((p) => p[f.parentCol] === v)) throw new DbError(`insert or update on ${t} violates foreign key ${f.col}`, "23503");
    }
  }

  private build(t: TableName, input: AnyRow): AnyRow {
    const row: AnyRow = { ...TABLES[t].defaults() };
    for (const [k, v] of Object.entries(input)) if (v !== undefined) row[k] = clone(v);
    for (const c of TABLES[t].key) if (row[c] === undefined || row[c] === null) throw new DbError(`null value in key column ${c} of ${t}`, "23502");
    return row;
  }

  async insert<T extends TableName>(table: T, rows: NewRow<T> | NewRow<T>[]): Promise<Row<T>[]> {
    const list = (Array.isArray(rows) ? rows : [rows]).map((r) => this.build(table, r as AnyRow));
    // atomikus: előbb minden sort ellenőrzünk (egymás közti ütközést is), csak utána írunk
    const staged: AnyRow[] = [];
    for (const r of list) {
      this.checkRow(table, r);
      for (const cols of this.keyCols(table)) {
        if (cols.every((c) => r[c] !== null && r[c] !== undefined) && staged.some((s) => cols.every((c) => s[c] === r[c]))) throw new DbError(`duplicate key in batch on ${table}`, "23505");
      }
      staged.push(r);
    }
    this.rows(table).push(...staged);
    this.changed();
    return clone(staged) as unknown as Row<T>[];
  }

  async update<T extends TableName>(table: T, where: Where, patch: NewRow<T>): Promise<Row<T>[]> {
    const targets = this.rows(table).filter((r) => matches(r, where));
    const p = Object.fromEntries(Object.entries(patch as AnyRow).filter(([, v]) => v !== undefined));
    const next = targets.map((r) => {
      const n: AnyRow = { ...r, ...clone(p) };
      if ("updated_at" in r && !("updated_at" in p)) n.updated_at = new Date().toISOString();
      return n;
    });
    next.forEach((n, i) => this.checkRow(table, n, targets[i]));
    targets.forEach((r, i) => Object.assign(r, next[i]));
    if (targets.length) this.changed();
    return clone(targets) as unknown as Row<T>[];
  }

  async upsert<T extends TableName>(table: T, rows: NewRow<T> | NewRow<T>[], onConflict: string[], opts: { ignoreDuplicates?: boolean } = {}): Promise<Row<T>[]> {
    const out: AnyRow[] = [];
    for (const input of Array.isArray(rows) ? rows : [rows]) {
      const inRow = input as AnyRow;
      const existing = this.rows(table).find((r) => onConflict.every((c) => r[c] === inRow[c]));
      if (existing) {
        if (opts.ignoreDuplicates) continue;
        const where = Object.fromEntries(onConflict.map((c) => [c, inRow[c] as Primitive]));
        out.push(...((await this.update(table, where, input)) as unknown as AnyRow[]));
      } else {
        out.push(...((await this.insert(table, input)) as unknown as AnyRow[]));
      }
    }
    return out as unknown as Row<T>[];
  }

  async remove<T extends TableName>(table: T, where: Where): Promise<number> {
    const doomed = this.rows(table).filter((r) => matches(r, where));
    if (!doomed.length) return 0;
    this.data[table] = this.rows(table).filter((r) => !doomed.includes(r));
    for (const f of FOREIGN_KEYS) {
      if (f.parent !== table) continue;
      const ids = doomed.map((d) => d[f.parentCol] as Primitive);
      if (f.action === "cascade") await this.remove(f.child, { [f.col]: { in: ids } });
      else for (const c of this.rows(f.child)) if (ids.includes(c[f.col] as Primitive)) c[f.col] = null;
    }
    this.changed();
    return doomed.length;
  }
}
