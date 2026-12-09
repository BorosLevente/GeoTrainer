import { shuffleWith, type Rng } from "./random";

/**
 * Válaszlehetőségek ország-/régiókérdésekhez. Nem „hamis változatosság”: a lehetőségek valódi, a tanulás szempontjából
 * releváns országok (a felhasználó saját keverései, ismert összehasonlító párok, ugyanazon kontinens), és a helyes
 * válasz pontosan egyszer szerepel. A sorrend seedelt, a körtervben rögzítve (újratöltéskor sem változik).
 */
export interface ChoiceEntity { id: string; group: string | null }

export function pickChoices(opts: {
  correctId: string; entities: ChoiceEntity[]; preferred?: string[]; restrictTo?: string[] | null; n?: number; rng: Rng; exclude?: string[];
}): string[] {
  const n = Math.max(2, opts.n ?? 4);
  const correct = opts.entities.find((e) => e.id === opts.correctId);
  const banned = new Set([opts.correctId, ...(opts.exclude ?? [])]);
  let pool = opts.entities.filter((e) => !banned.has(e.id));
  if (opts.restrictTo && opts.restrictTo.length >= 2) pool = pool.filter((e) => opts.restrictTo!.includes(e.id));
  const out: string[] = [];
  for (const id of opts.preferred ?? []) {
    if (out.length >= Math.ceil((n - 1) / 2)) break;
    if (pool.some((e) => e.id === id) && !out.includes(id)) out.push(id);
  }
  const sameGroup = shuffleWith(pool.filter((e) => correct?.group && e.group === correct.group && !out.includes(e.id)), opts.rng);
  for (const e of sameGroup) { if (out.length >= n - 1) break; out.push(e.id); }
  const any = shuffleWith(pool.filter((e) => !out.includes(e.id)), opts.rng);
  for (const e of any) { if (out.length >= n - 1) break; out.push(e.id); }
  return shuffleWith([opts.correctId, ...out], opts.rng);
}
