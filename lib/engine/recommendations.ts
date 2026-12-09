import type { FullAnalytics } from "./analytics";

/**
 * Személyre szabott gyakorlási ajánlások (Master Spec 9) – átlátható szabályok a tárolt eredményekből.
 * Minden ajánlás indoklást tartalmaz, és egy konkrét, elindítható kör-beállítást.
 */
export interface Recommendation {
  key: string; title: string; reason: string; priority: number;
  mode: string; params: Record<string, string | number | string[]>;
}

export function recommend(a: FullAnalytics, ctx: { dueCount: number; countryName: (id: string) => string; categoryName: (id: string) => string; unseenCount: number }): Recommendation[] {
  const out: Recommendation[] = [];
  if (ctx.dueCount > 0) out.push({ key: "due", title: "Esedékes ismétlések", reason: `${ctx.dueCount} kérdés esedékes a tanulási ütemterv szerint.`, priority: 100, mode: "mistakes", params: { count: Math.min(20, ctx.dueCount) } });
  const pair = a.confusions[0];
  if (pair && pair.count >= 2) {
    out.push({ key: "confusion", title: `${ctx.countryName(pair.expected)} vs. ${ctx.countryName(pair.chosen)}`, reason: `${pair.count}× választottad ${ctx.countryName(pair.chosen)}-t, amikor ${ctx.countryName(pair.expected)} volt a helyes válasz.`, priority: 90, mode: "compare", params: { countryIds: [pair.expected, pair.chosen], count: 8 } });
  }
  const weakCountry = a.countryMastery.filter((m) => m.score !== null && m.score < 0.6).sort((x, y) => (x.score ?? 0) - (y.score ?? 0))[0];
  if (weakCountry) out.push({ key: "weak-country", title: `Gyakorold: ${ctx.countryName(weakCountry.key)}`, reason: `Tudásszint: ${weakCountry.level} (${Math.round((weakCountry.score ?? 0) * 100)}%).`, priority: 80, mode: "clue", params: { countryIds: [weakCountry.key], count: 8 } });
  const weakCat = a.byCategory.filter((b) => b.total >= 5 && b.accuracy < 0.6).sort((x, y) => x.accuracy - y.accuracy)[0];
  if (weakCat) out.push({ key: "weak-category", title: `Kategória: ${ctx.categoryName(weakCat.key)}`, reason: `Pontosság ebben a kategóriában: ${Math.round(weakCat.accuracy * 100)}% (${weakCat.total} válasz).`, priority: 70, mode: "clue", params: { categoryIds: [weakCat.key], count: 10 } });
  if (a.calibration.overconfidentErrors >= 3) out.push({ key: "overconfident", title: "Túl magabiztos hibák", reason: `${a.calibration.overconfidentErrors} hibás válaszodnál jelölted, hogy „biztos vagy”. Ismételd át ezeket.`, priority: 60, mode: "mistakes", params: { count: 10 } });
  if (ctx.unseenCount > 0) out.push({ key: "explore", title: "Új kérdések felfedezése", reason: `${ctx.unseenCount} jóváhagyott kérdést még nem láttál.`, priority: a.overview.total < 20 ? 85 : 40, mode: "clue", params: { count: 10 } });
  if (!out.length) out.push({ key: "start", title: "Kezdd egy vegyes körrel", reason: "Még kevés az adat a személyre szabáshoz – egy vegyes kör után pontosabb ajánlásokat kapsz.", priority: 10, mode: "clue", params: { count: 10 } });
  return out.sort((x, y) => y.priority - x.priority).slice(0, 4);
}

/** Ajánlás → /practice URL (a beállítások előtöltésével). */
export function recommendationHref(r: Recommendation): string {
  const q = new URLSearchParams({ mode: r.mode });
  for (const [k, v] of Object.entries(r.params)) q.set(k, Array.isArray(v) ? v.join(",") : String(v));
  return `/practice?${q.toString()}`;
}
