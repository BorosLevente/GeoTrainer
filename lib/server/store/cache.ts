import type { TableName } from "@/types/domain";
import type { DataStore, ListOptions, NewRow, Row, Where } from "./types";

/**
 * Rövid élettartamú olvasási gyorsítótár a ritkán változó, közös (nem felhasználóhoz kötött) táblákra.
 * Minden oldalbetöltés így nem kérdezi le újra az országokat, kérdéseket stb. A saját példányban történt írás azonnal
 * érvényteleníti az adott táblát; több szerverpéldány között legfeljebb TTL ideig lehet régi adat (docs/ARCHITECTURE.md).
 * Felhasználóhoz kötött szűrésű lekérdezés (user_id, submitted_by …) sosem kerül a gyorsítótárba.
 */
const SHARED: ReadonlySet<TableName> = new Set<TableName>([
  "countries", "regions", "categories", "country_comparisons", "coverage_records", "clues", "clue_images",
  "questions", "question_countries", "question_options", "app_settings"
]);
const PERSONAL_KEYS = ["user_id", "submitted_by", "reviewed_by", "created_by", "teacher_id", "reporter_id"];

export class CachingStore implements DataStore {
  readonly kind: DataStore["kind"];
  private entries = new Map<string, { at: number; value: Promise<unknown> }>();
  constructor(private inner: DataStore, private ttlMs = 60_000, private now: () => number = Date.now) { this.kind = inner.kind; }

  private cacheable(table: TableName, where?: Where) {
    return SHARED.has(table) && !Object.keys(where ?? {}).some((k) => PERSONAL_KEYS.includes(k));
  }
  private cached<V>(key: string, load: () => Promise<V>): Promise<V> {
    const hit = this.entries.get(key);
    if (hit && this.now() - hit.at < this.ttlMs) return hit.value as Promise<V>;
    const value = load();
    this.entries.set(key, { at: this.now(), value });
    value.catch(() => this.entries.delete(key)); // hibát nem tárolunk
    return value;
  }
  /** Egy tábla összes tárolt eredményének eldobása (írás után). */
  invalidate(table: TableName) {
    for (const k of this.entries.keys()) if (k.startsWith(`${table}|`)) this.entries.delete(k);
  }

  list<T extends TableName>(table: T, opts: ListOptions = {}): Promise<Row<T>[]> {
    if (!this.cacheable(table, opts.where)) return this.inner.list(table, opts);
    // másolat: a hívó módosíthatja a tömböt anélkül, hogy a tárolt példány változna
    return this.cached(`${table}|list|${JSON.stringify(opts)}`, () => this.inner.list(table, opts)).then((rows) => rows.slice());
  }
  first<T extends TableName>(table: T, where: Where): Promise<Row<T> | null> { return this.inner.first(table, where); }
  count<T extends TableName>(table: T, where?: Where): Promise<number> {
    if (!this.cacheable(table, where)) return this.inner.count(table, where);
    return this.cached(`${table}|count|${JSON.stringify(where ?? {})}`, () => this.inner.count(table, where));
  }
  async insert<T extends TableName>(table: T, rows: NewRow<T> | NewRow<T>[]) { try { return await this.inner.insert(table, rows); } finally { this.invalidate(table); } }
  async update<T extends TableName>(table: T, where: Where, patch: NewRow<T>) { try { return await this.inner.update(table, where, patch); } finally { this.invalidate(table); } }
  async upsert<T extends TableName>(table: T, rows: NewRow<T> | NewRow<T>[], onConflict: string[], opts?: { ignoreDuplicates?: boolean }) {
    try { return await this.inner.upsert(table, rows, onConflict, opts); } finally { this.invalidate(table); }
  }
  async remove<T extends TableName>(table: T, where: Where) { try { return await this.inner.remove(table, where); } finally { this.invalidate(table); } }
}
