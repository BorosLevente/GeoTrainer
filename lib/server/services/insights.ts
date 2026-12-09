import { fullAnalytics, type FullAnalytics } from "@/lib/engine/analytics";
import { BADGES, dailyChallengeIds, earnedBadges, levelFromXp, localDay, streak, totalXp } from "@/lib/engine/gamification";
import { recommend, type Recommendation } from "@/lib/engine/recommendations";
import { isDue } from "@/lib/engine/srs";
import type { UserSettings } from "@/types/domain";
import { z } from "zod";
import { badRequest } from "../errors";
import { loadCategories, loadCountries } from "./catalog";
import { appSetting, requireRegistered, requireViewer, type Ctx } from "./context";
import { loadFacts, loadProgress, questionMetaMap, toFacts } from "./learner";

/** Statisztika + ajánlások + gamification egy betöltéssel (Dashboard, Statisztikák, Kihívások). */
export interface Insights {
  analytics: FullAnalytics; recommendations: Recommendation[]; dueCount: number; unseenCount: number;
  countryNames: Record<string, { name: string; iso2: string }>; categoryNames: Record<string, string>; regionNames: Record<string, string>;
  game: GameProfile | null;
}
export interface GameProfile {
  xp: number; level: ReturnType<typeof levelFromXp>; streak: { current: number; best: number }; todayXp: number;
  badges: { key: string; title: string; description: string; icon: string; earnedAt: string | null }[];
  daily: { available: boolean; completedToday: boolean };
}

export async function gamificationEnabled(ctx: Ctx): Promise<boolean> {
  const global = await appSetting(ctx.store, "gamification_enabled", true);
  return global && ctx.viewer?.settings.gamificationEnabled !== false;
}

export async function loadInsights(ctx: Ctx): Promise<Insights> {
  const v = requireViewer(ctx);
  const [meta, countries, categories, regions, progress] = await Promise.all([
    questionMetaMap(ctx.store), loadCountries(ctx.store), loadCategories(ctx.store), ctx.store.list("regions"), loadProgress(ctx.store, v.id)
  ]);
  const facts = await loadFacts(ctx.store, v.id, meta);
  const analytics = fullAnalytics(facts, ctx.now);
  const approved = new Set((await ctx.store.list("questions", { where: { status: "approved" } })).map((q) => q.id));
  const dueCount = [...progress].filter(([qid, p]) => approved.has(qid) && isDue(p, ctx.now)).length;
  const unseenCount = [...approved].filter((id) => !progress.has(id)).length;
  const countryNames = Object.fromEntries(countries.map((c) => [c.id, { name: c.name_hu, iso2: c.iso2 }]));
  const categoryNames = Object.fromEntries(categories.map((c) => [c.id, c.name_hu]));
  const recommendations = recommend(analytics, { dueCount, unseenCount, countryName: (id) => countryNames[id]?.name ?? "?", categoryName: (id) => categoryNames[id] ?? "?" });

  let game: GameProfile | null = null;
  if (await gamificationEnabled(ctx)) {
    const xp = totalXp(facts);
    const mastered = analytics.countryMastery.filter((m) => m.level === "magabiztos" || m.level === "mester").length;
    const earned = earnedBadges(facts, { now: ctx.now, masteredCountries: mastered });
    if (!v.isGuest) for (const key of earned) await ctx.store.upsert("user_achievements", { user_id: v.id, achievement_key: key, earned_at: ctx.now.toISOString() }, ["user_id", "achievement_key"], { ignoreDuplicates: true });
    const stored = v.isGuest ? [] : await ctx.store.list("user_achievements", { where: { user_id: v.id } });
    const today = localDay(ctx.now.toISOString());
    const dailySessions = await ctx.store.list("practice_sessions", { where: { user_id: v.id, mode: "daily" } });
    game = {
      xp: xp.total, level: levelFromXp(xp.total), streak: streak(facts, ctx.now), todayXp: xp.byDay.get(today) ?? 0,
      badges: BADGES.map((b) => ({ ...b, earnedAt: stored.find((s) => s.achievement_key === b.key)?.earned_at ?? (earned.includes(b.key) ? ctx.now.toISOString() : null) })),
      daily: { available: dailyChallengeIds([...approved], today).length > 0, completedToday: dailySessions.some((s) => !!s.finished_at && localDay(s.started_at) === today) }
    };
  }
  return { analytics, recommendations, dueCount, unseenCount, countryNames, categoryNames, regionNames: Object.fromEntries(regions.map((r) => [r.id, r.name_hu])), game };
}

/** Heti ranglista – csak ha az admin engedélyezte, és csak a kifejezetten hozzájáruló (opt-in) felhasználók, megjelenített névvel. */
export async function leaderboard(ctx: Ctx): Promise<{ enabled: boolean; optedIn: boolean; rows: { rank: number; name: string; xp: number; isMe: boolean }[] }> {
  const v = requireViewer(ctx);
  const enabled = (await appSetting(ctx.store, "leaderboard_enabled", false)) && (await gamificationEnabled(ctx));
  const optedIn = !!v.settings.leaderboardOptIn;
  if (!enabled) return { enabled, optedIn, rows: [] };
  const profiles = (await ctx.store.list("profiles", { where: { is_guest: false } })).filter((p) => p.settings?.leaderboardOptIn && p.settings?.gamificationEnabled !== false);
  const meta = await questionMetaMap(ctx.store);
  const weekAgo = new Date(ctx.now.getTime() - 7 * 86_400_000).toISOString();
  const rows = await Promise.all(profiles.map(async (p) => {
    const at = await ctx.store.list("attempts", { where: { user_id: p.id, created_at: { gte: weekAgo } } });
    return { id: p.id, name: p.display_name, xp: totalXp(toFacts(at, meta)).total };
  }));
  return { enabled, optedIn, rows: rows.filter((r) => r.xp > 0).sort((a, b) => b.xp - a.xp).slice(0, 20).map((r, i) => ({ rank: i + 1, name: r.name, xp: r.xp, isMe: r.id === v.id })) };
}

/* ------------------------------------------------------------------ fiók: beállítások, export, törlés */

export const settingsSchema = z.object({
  displayName: z.string().trim().min(2, "Legalább 2 karakter").max(40).optional(),
  locale: z.enum(["hu", "en"]).optional(),
  confidenceEnabled: z.boolean().optional(),
  feedbackMode: z.enum(["immediate", "end"]).optional(),
  gamificationEnabled: z.boolean().optional(),
  leaderboardOptIn: z.boolean().optional()
});

export async function updateSettings(ctx: Ctx, raw: unknown): Promise<UserSettings> {
  const v = requireViewer(ctx);
  const p = settingsSchema.parse(raw);
  if (p.leaderboardOptIn && v.isGuest) throw badRequest("Ranglistán csak regisztrált felhasználó szerepelhet.");
  const { displayName, ...rest } = p;
  const settings = { ...v.settings, ...Object.fromEntries(Object.entries(rest).filter(([, x]) => x !== undefined)) } as UserSettings;
  await ctx.store.update("profiles", { id: v.id }, { settings, ...(displayName ? { display_name: displayName } : {}) });
  return settings;
}

/** Tanári funkciók önkiszolgáló bekapcsolása (osztálylétrehozás). Az admin visszavonhatja. */
export async function setTeacherSelf(ctx: Ctx, enable: boolean): Promise<void> {
  const v = requireRegistered(ctx);
  if (enable) await ctx.store.upsert("user_roles", { user_id: v.id, role: "teacher", granted_by: v.id }, ["user_id", "role"], { ignoreDuplicates: true });
  else await ctx.store.remove("user_roles", { user_id: v.id, role: "teacher" });
}

/** Adathordozhatóság (GDPR 20. cikk jellegű export): a felhasználó saját adatai JSON-ban. */
export async function exportMyData(ctx: Ctx) {
  const v = requireViewer(ctx);
  const s = ctx.store;
  const [profile, roles, sessions, attempts, progress, favorites, reports, memberships, classes, submitted, achievements] = await Promise.all([
    s.first("profiles", { id: v.id }), s.list("user_roles", { where: { user_id: v.id } }), s.list("practice_sessions", { where: { user_id: v.id } }),
    s.list("attempts", { where: { user_id: v.id } }), s.list("user_question_progress", { where: { user_id: v.id } }), s.list("favorites", { where: { user_id: v.id } }),
    s.list("question_reports", { where: { reporter_id: v.id } }), s.list("class_members", { where: { user_id: v.id } }), s.list("classes", { where: { teacher_id: v.id } }),
    s.list("questions", { where: { submitted_by: v.id } }), s.list("user_achievements", { where: { user_id: v.id } })
  ]);
  return {
    exportedAt: ctx.now.toISOString(), format: "geotrainer-export-v1", email: v.email, profile, roles, sessions, attempts, progress, favorites,
    reports, classMemberships: memberships, classesTaught: classes, submittedQuestions: submitted, achievements
  };
}
