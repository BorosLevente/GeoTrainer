import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { MemoryStore, type Snapshot } from "./memory";

/**
 * Helyi demo-adatbázis: memóriában dolgozik, minden írás után atomikusan (temp fájl + rename) lemezre menti.
 * Csak fejlesztésre / kipróbálásra való (egy folyamat, nincs párhuzamos írók közti zárolás).
 */
export class FileStore extends MemoryStore {
  readonly kind = "file" as const;
  constructor(private file: string, seed: () => Snapshot) {
    super(existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Snapshot) : seed());
    if (!existsSync(file)) this.changed();
  }
  protected changed(): void {
    mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.snapshot()));
    renameSync(tmp, this.file);
  }
}
