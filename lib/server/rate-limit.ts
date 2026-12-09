import { AppError } from "./errors";

/**
 * Egyszerű, folyamaton belüli fix ablakos rate limit. Egy szerverpéldányon belül véd (helyi és kis forgalmú üzem);
 * több példányos (serverless) éles környezetben megosztott tárolóra kell cserélni – lásd docs/KNOWN_ISSUES.md.
 */
const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): void {
  const b = buckets.get(key);
  if (!b || b.reset <= now) { buckets.set(key, { count: 1, reset: now + windowMs }); return; }
  b.count++;
  if (b.count > limit) throw new AppError(429, "Túl sok kérés rövid idő alatt. Várj egy kicsit, és próbáld újra.", "rate_limited");
  if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
}
export const resetRateLimits = () => buckets.clear();
