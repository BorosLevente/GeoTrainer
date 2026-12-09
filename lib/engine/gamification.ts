import type { AttemptFact } from "./analytics";
import { hashSeed, mulberry32, shuffleWith } from "./random";

/**
 * Gamification (Phase 8). Minden érték a szerveroldalon ellenőrzött, tárolt válaszokból SZÁMOLÓDIK – nincs kliens által
 * küldött pontszám, így nem csalható egyszerűen. A tanulási statisztikát nem módosítja (külön réteg, kikapcsolható).
 *
 * Csalásvédelem:
 *  - XP csak a kérdés NAPI ELSŐ megválaszolásáért jár (ugyanazt a könnyű kérdést ismételgetve nem gyűjthető);
 *  - napi XP-plafon;
 *  - a válaszidő szerveroldalon korlátozott (lásd practice service).
 */
export const DAILY_XP_CAP = 600;
export const TZ = "Europe/Budapest";

export function localDay(iso: string, tz = TZ): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

export function xpForAttempt(a: Pick<AttemptFact, "is_correct" | "difficulty" | "mode" | "time_ms" | "timed_out">): number {
  if (a.timed_out) return 1;
  if (!a.is_correct) return 2; // részvételért
  let xp = 10 * Math.min(3, Math.max(1, a.difficulty));
  if (a.mode === "lightning" && a.time_ms < 5000) xp += 5;
  return xp;
}

export function totalXp(xs: AttemptFact[]): { total: number; byDay: Map<string, number> } {
  const seen = new Set<string>();
  const byDay = new Map<string, number>();
  for (const a of [...xs].sort((x, y) => x.created_at.localeCompare(y.created_at))) {
    const day = localDay(a.created_at);
    const k = `${day}|${a.question_id}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const cur = byDay.get(day) ?? 0;
    byDay.set(day, Math.min(DAILY_XP_CAP, cur + xpForAttempt(a)));
  }
  let total = 0; for (const v of byDay.values()) total += v;
  return { total, byDay };
}

/** Szint: L. szinthez 50·L·(L−1) összes XP kell (1: 0, 2: 100, 3: 300, 4: 600 …). */
export function levelFromXp(xp: number): { level: number; current: number; next: number; progress: number } {
  let level = 1;
  while (50 * (level + 1) * level <= xp) level++;
  const current = 50 * level * (level - 1), next = 50 * (level + 1) * level;
  return { level, current, next, progress: (xp - current) / (next - current) };
}

/** Egymást követő napok (helyi idő), amelyeken volt válasz; a sorozat ma vagy tegnap végződhet. */
export function streak(xs: Pick<AttemptFact, "created_at">[], now: Date): { current: number; best: number } {
  const days = [...new Set(xs.map((a) => localDay(a.created_at)))].sort();
  if (!days.length) return { current: 0, best: 0 };
  const toNum = (d: string) => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000);
  const nums = days.map(toNum);
  let best = 1, run = 1;
  for (let i = 1; i < nums.length; i++) { run = nums[i] === nums[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); }
  const today = toNum(localDay(now.toISOString()));
  const last = nums[nums.length - 1];
  let current = 0;
  if (last === today || last === today - 1) {
    current = 1;
    for (let i = nums.length - 1; i > 0 && nums[i] === nums[i - 1] + 1; i--) current++;
  }
  return { current, best };
}

export interface BadgeDef { key: string; title: string; description: string; icon: string }
export const BADGES: BadgeDef[] = [
  { key: "first_answer", title: "Első lépés", description: "Megválaszoltad az első kérdést.", icon: "Footprints" },
  { key: "answers_100", title: "Szorgalmas felfedező", description: "100 megválaszolt kérdés.", icon: "Compass" },
  { key: "correct_run_10", title: "Sorozatban 10", description: "10 helyes válasz egymás után.", icon: "Flame" },
  { key: "streak_7", title: "Egy hét kitartás", description: "7 egymást követő napon gyakoroltál.", icon: "CalendarCheck" },
  { key: "countries_10", title: "Világjáró", description: "10 különböző ország kérdéseire válaszoltál.", icon: "Globe2" },
  { key: "mastery_5", title: "Országszakértő", description: "5 országban elérted a „magabiztos” szintet.", icon: "Award" },
  { key: "lightning_10", title: "Villámgyors", description: "10 helyes villámválasz 5 másodpercen belül.", icon: "Zap" },
  { key: "calibrated", title: "Jól kalibrált", description: "20 „biztos vagyok” válaszodból legalább 90% helyes.", icon: "Target" }
];

export function earnedBadges(xs: AttemptFact[], ctx: { now: Date; masteredCountries: number }): string[] {
  const out: string[] = [];
  if (xs.length >= 1) out.push("first_answer");
  if (xs.length >= 100) out.push("answers_100");
  let run = 0, bestRun = 0;
  for (const a of [...xs].sort((x, y) => x.created_at.localeCompare(y.created_at))) { run = a.is_correct ? run + 1 : 0; bestRun = Math.max(bestRun, run); }
  if (bestRun >= 10) out.push("correct_run_10");
  if (streak(xs, ctx.now).best >= 7) out.push("streak_7");
  if (new Set(xs.map((a) => a.country_id).filter(Boolean)).size >= 10) out.push("countries_10");
  if (ctx.masteredCountries >= 5) out.push("mastery_5");
  if (xs.filter((a) => a.mode === "lightning" && a.is_correct && a.time_ms < 5000).length >= 10) out.push("lightning_10");
  const sure = xs.filter((a) => a.confidence === 3);
  if (sure.length >= 20 && sure.filter((a) => a.is_correct).length / sure.length >= 0.9) out.push("calibrated");
  return out;
}

/** Napi kihívás: a dátumból seedelt, mindenkinek azonos kérdéssor. */
export function dailyChallengeIds(poolIds: string[], day: string, n = 5): string[] {
  return shuffleWith([...poolIds].sort(), mulberry32(hashSeed(`daily:${day}`))).slice(0, n);
}
