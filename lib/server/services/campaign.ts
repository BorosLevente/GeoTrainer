import type { Ctx } from "./context";
import { loadCountries } from "./catalog";
import { buildPath, type PathUnit, type SessionResult } from "@/lib/campaign";

/** A bejelentkezett felhasználó kampány-ösvénye: befejezett körök országai + pontossága alapján. */
export async function loadCampaign(ctx: Ctx): Promise<{ path: PathUnit[]; idOf: Record<string, string>; nameOf: Record<string, string> }> {
  const countries = await loadCountries(ctx.store);
  const isoOf = new Map(countries.map((c) => [c.id, c.iso2]));
  const results: SessionResult[] = [];
  if (ctx.viewer) {
    const [sessions, attempts] = await Promise.all([
      ctx.store.list("practice_sessions", { where: { user_id: ctx.viewer.id } }),
      ctx.store.list("attempts", { where: { user_id: ctx.viewer.id } })
    ]);
    const bySession = new Map<string, { answered: number; correct: number }>();
    for (const a of attempts) {
      const s = bySession.get(a.session_id) ?? { answered: 0, correct: 0 };
      s.answered++; if (a.is_correct) s.correct++;
      bySession.set(a.session_id, s);
    }
    for (const s of sessions) {
      const ids = s.settings?.countryIds ?? [];
      const r = bySession.get(s.id);
      if (!ids.length || !r || !s.finished_at) continue;
      results.push({ countries: ids.map((id) => isoOf.get(id) ?? id), ...r });
    }
  }
  return {
    path: buildPath(results, new Set(countries.map((c) => c.iso2))),
    idOf: Object.fromEntries(countries.map((c) => [c.iso2, c.id])),
    nameOf: Object.fromEntries(countries.map((c) => [c.iso2, c.name_hu]))
  };
}
