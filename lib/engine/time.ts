/** A válaszidő felső korlátja (egyezik az attempts_time_ms_max adatbázis-megszorítással, 0004). */
export const MAX_TIME_MS = 3_600_000;
export function clampTime(ms: number): number {
  if (!Number.isFinite(ms)) return 0;
  return Math.min(MAX_TIME_MS, Math.max(0, Math.round(ms)));
}
