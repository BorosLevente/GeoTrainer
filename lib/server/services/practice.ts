import { z } from "zod";
import { confusionPairsUndirected, targetDifficulty } from "@/lib/engine/analytics";
import { pickChoices } from "@/lib/engine/distractors";
import { dailyChallengeIds, localDay } from "@/lib/engine/gamification";
import { gradeAnswer, type AnswerInput } from "@/lib/engine/grading";
import { hashSeed, mulberry32, shuffleWith } from "@/lib/engine/random";
import { selectQuestions, type CandidateMeta } from "@/lib/engine/selection";
import { nextProgress } from "@/lib/engine/srs";
import { clampTime } from "@/lib/engine/time";
import type {
  AttemptRow, CountryRow, PracticeMode, PracticeSessionRow, PracticeSettings, Presentation, QuestionType, RoundItem, SessionMode, SourceRef, StreetViewLocation
} from "@/types/domain";
import { PRACTICE_MODES } from "@/types/domain";
import { AppError, badRequest, forbidden, notFound } from "../errors";
import { countryEntities, loadComparisons, loadCountries, loadFullQuestions, loadRegions, regionEntities, type FullQuestion } from "./catalog";
import { requireViewer, type Ctx } from "./context";
import { loadAttempts, loadProgress, questionMetaMap, toFacts } from "./learner";

/* ------------------------------------------------------------------ beállítások */

export const roundRequestSchema = z.object({
  mode: z.enum([...PRACTICE_MODES, "daily"] as [string, ...string[]]),
  countryIds: z.array(z.string().uuid()).max(60).default([]),
  continent: z.string().max(40).nullable().optional(),
  regionCountryId: z.string().uuid().nullable().optional(),
  categoryIds: z.array(z.string().uuid()).max(20).default([]),
  difficulty: z.number().int().min(1).max(3).nullable().default(null),
  count: z.number().int().min(1).max(50).default(10),
  timeLimitS: z.number().int().min(3).max(300).nullable().optional(),
  hints: z.boolean().default(false),
  feedback: z.enum(["immediate", "end"]).default("immediate"),
  confidence: z.boolean().default(false)
});
export type RoundRequest = z.infer<typeof roundRequestSchema>;

interface ModeSpec { types: QuestionType[]; needsMedia?: boolean; review?: boolean; defaultTime?: number }
export const MODE_SPECS: Record<PracticeMode | "daily", ModeSpec> = {
  image: { types: ["country", "multiple_choice", "image"], needsMedia: true },
  compare: { types: ["country", "multiple_choice", "true_false"] },
  clue: { types: ["country", "multiple_choice", "true_false", "text"] },
  mistakes: { types: ["country", "multiple_choice", "true_false", "text", "region", "image"], review: true },
  lightning: { types: ["country", "multiple_choice", "true_false"], defaultTime: 10 },
  free_text: { types: ["country", "region", "text"] },
  region: { types: ["region"] },
  map: { types: ["country"] },
  daily: { types: ["country", "multiple_choice", "true_false"] }
};

export function presentationFor(mode: string, type: QuestionType): Presentation {
  if (type === "true_false") return "true_false";
  if (type === "text") return "text";
  if (type === "multiple_choice" || type === "image") return "options";
  if (mode === "free_text") return "free_text";
  if (mode === "map" && type === "country") return "map";
  return "options";
}

const hasMedia = (q: FullQuestion) => !!q.streetview || !!q.image_url;

/** A mód és a szűrők szerinti jelölt kérdések (csak jóváhagyott kérdések – Phase 6 kilépési feltétel). */
export function filterPool(questions: FullQuestion[], mode: string, s: RoundRequest | PracticeSettings, countries: CountryRow[], opts: { mapsAvailable: boolean }): FullQuestion[] {
  const spec = MODE_SPECS[mode as PracticeMode] ?? MODE_SPECS.clue;
  const continentOf = new Map(countries.map((c) => [c.id, c.continent]));
  return questions.filter((q) => {
    if (q.status !== "approved") return false;
    if (!spec.types.includes(q.type)) return false;
    if (q.type === "image" && !q.image_url) return false;
    if (q.streetview && !opts.mapsAvailable) return false; // kulcs nélkül a panorámás kérdés megválaszolhatatlan
    if (spec.needsMedia && !hasMedia(q)) return false;
    if ((q.type === "country" || q.type === "region") && q.countryIds.length !== 1) return false;
    if (q.type === "multiple_choice" && q.options.filter((o) => o.is_correct).length !== 1) return false;
    if (mode === "compare") {
      if (s.countryIds.length < 2 || !q.countryIds.length || !q.countryIds.every((id) => s.countryIds.includes(id))) return false;
    } else if (s.countryIds.length && !q.countryIds.some((id) => s.countryIds.includes(id))) return false;
    // Egy ország gyakorlásakor a „melyik ország?” kérdés triviális lenne (a válasz mindig a kiválasztott ország).
    if (mode !== "region" && mode !== "compare" && s.countryIds.length === 1 && (q.type === "country" || q.tags.some((t) => t === "which-country" || t === "megkulonbozteto"))) return false;
    if (s.continent && !q.countryIds.every((id) => continentOf.get(id) === s.continent)) return false;
    if (mode === "region" && s.regionCountryId && !q.countryIds.includes(s.regionCountryId)) return false;
    if (s.categoryIds.length && (!q.category_id || !s.categoryIds.includes(q.category_id))) return false;
    if (s.difficulty && q.difficulty !== s.difficulty) return false;
    return true;
  });
}

/* ------------------------------------------------------------------ kör létrehozása */

export interface CreateRoundResult { sessionId: string; count: number; limitedMessage: string | null }

export async function createRound(ctx: Ctx, raw: unknown, opts: { mapsAvailable: boolean; assignmentId?: string }): Promise<CreateRoundResult> {
  const viewer = requireViewer(ctx);
  let req = roundRequestSchema.parse(raw);
  let sessionMode: SessionMode = req.mode as SessionMode;
  let assignmentId: string | null = null;

  if (opts.assignmentId) {
    const a = await ctx.store.first("assignments", { id: opts.assignmentId });
    if (!a) throw notFound("A feladat nem található.");
    const member = await ctx.store.first("class_members", { class_id: a.class_id, user_id: viewer.id });
    if (!member) throw forbidden("Ez a feladat nem a te osztályodé.");
    req = roundRequestSchema.parse({ ...a.settings, mode: a.settings.mode });
    sessionMode = "assignment"; assignmentId = a.id;
  }
  if (req.mode === "compare" && req.countryIds.length < 2) throw badRequest("Az összehasonlításhoz legalább két országot válassz.");

  const { store, now } = ctx;
  const [questions, countries, comparisons] = await Promise.all([loadFullQuestions(store, { status: "approved" }), loadCountries(store), loadComparisons(store)]);
  let pool = filterPool(questions, req.mode, req, countries, opts);

  const [progress, attempts, meta] = await Promise.all([loadProgress(store, viewer.id), loadAttempts(store, viewer.id, 500), questionMetaMap(store)]);
  const facts = toFacts(attempts, meta);
  const countryAccuracy = new Map<string, { total: number; correct: number }>();
  for (const f of facts) if (f.country_id) { const g = countryAccuracy.get(f.country_id) ?? { total: 0, correct: 0 }; g.total++; if (f.is_correct) g.correct++; countryAccuracy.set(f.country_id, g); }
  const pairs = confusionPairsUndirected(facts, 10);
  const confusionCountryIds = new Set(pairs.flatMap((p) => [p.a, p.b]));
  const lastSession = (await store.list("practice_sessions", { where: { user_id: viewer.id }, order: [{ col: "started_at", asc: false }], limit: 1 }))[0];
  const lastRoundCountryIds = lastSession ? [...new Set(lastSession.items.flatMap((i) => questions.find((q) => q.id === i.question_id)?.countryIds ?? []))] : [];
  const nameOf = (id: string) => countries.find((c) => c.id === id)?.name_hu ?? "?";

  let count = req.count;
  if (req.mode === "daily") {
    const day = localDay(now.toISOString());
    const ids = dailyChallengeIds(pool.map((q) => q.id), day, 5);
    pool = pool.filter((q) => ids.includes(q.id));
    count = ids.length;
  }
  if (!pool.length) {
    const hint = MODE_SPECS[req.mode as PracticeMode]?.needsMedia && !opts.mapsAvailable
      ? "A képes (Street View) módhoz Google Maps API-kulcs és jóváhagyott Street View-kérdések kellenek. Demo módban ez nem érhető el – lásd docs/GOOGLE_MAPS_SETUP.md."
      : req.mode === "mistakes" ? "Még nincs ismételnivaló: itt a korábban elrontott, tippelt vagy esedékes kérdéseid jelennek meg." : "A választott beállításokhoz nincs jóváhagyott kérdés. Bővítsd a szűrőt.";
    throw new AppError(422, hint, "empty_pool");
  }

  const seed = hashSeed(`${viewer.id}:${now.toISOString()}:${req.mode}`);
  const cands: CandidateMeta[] = pool.map((q) => ({ id: q.id, countryIds: q.countryIds, regionId: q.region_id, categoryId: q.category_id, difficulty: q.difficulty, locationKey: q.location_key }));
  const sel = req.mode === "daily"
    ? { picks: shuffleWith(cands, mulberry32(seed)).map((meta) => ({ meta, score: 1, reasons: ["napi kihívás (mindenkinek azonos)"], due: false })), limited: null, dueTotal: 0 }
    : selectQuestions({
      candidates: cands, count, progress, recentQuestionIds: attempts.map((a) => a.question_id), lastRoundCountryIds, countryAccuracy, confusionCountryIds,
      targetDifficulty: req.difficulty ? null : targetDifficulty(facts), now, seed, review: !!MODE_SPECS[req.mode as PracticeMode]?.review, countryName: nameOf
    });
  if (!sel.picks.length) throw new AppError(422, "Még nincs ismételnivaló: itt a korábban elrontott, tippelt vagy esedékes kérdéseid jelennek meg.", "empty_pool");

  const rng = mulberry32(seed ^ 0x9e3779b9);
  const countryChoices = countries.map((c) => ({ id: c.id, group: c.continent }));
  const regions = await loadRegions(store);
  const items: RoundItem[] = sel.picks.map((p) => {
    const q = pool.find((x) => x.id === p.meta.id)!;
    const presentation = presentationFor(req.mode, q.type);
    const item: RoundItem = { question_id: q.id, presentation, reasons: p.reasons, due_review: p.due };
    if (presentation === "options" && q.type === "country") {
      const correct = q.countryIds[0];
      const preferred = [
        ...pairs.filter((x) => x.a === correct || x.b === correct).map((x) => (x.a === correct ? x.b : x.a)),
        ...comparisons.filter((c) => c.country_a_id === correct || c.country_b_id === correct).map((c) => (c.country_a_id === correct ? c.country_b_id : c.country_a_id))
      ];
      item.choice_ids = pickChoices({ correctId: correct, entities: countryChoices, preferred, restrictTo: req.mode === "compare" ? req.countryIds : null, n: req.mode === "compare" ? Math.min(4, req.countryIds.length) : 4, rng });
    } else if (presentation === "options" && q.type === "region") {
      const regs = regions.filter((r) => r.country_id === q.countryIds[0]).map((r) => ({ id: r.id, group: r.kind }));
      item.choice_ids = pickChoices({ correctId: q.region_id!, entities: regs, n: 4, rng });
    }
    return item;
  });

  const timeLimitS = req.timeLimitS ?? MODE_SPECS[req.mode as PracticeMode]?.defaultTime ?? null;
  const settings: PracticeSettings = { ...req, mode: req.mode as SessionMode, timeLimitS };
  const [row] = await store.insert("practice_sessions", {
    user_id: viewer.id, mode: sessionMode, settings, items, started_at: now.toISOString(), time_limit_s: timeLimitS, assignment_id: assignmentId,
    selection_log: sel.picks.map((p) => ({ question_id: p.meta.id, score: Number.isFinite(p.score) ? p.score : -1, reasons: p.reasons }))
  });
  return { sessionId: row.id, count: items.length, limitedMessage: sel.limited?.message ?? null };
}

/* ------------------------------------------------------------------ kör megjelenítése (kliensbiztos) */

export interface Feedback {
  correct: boolean; timedOut: boolean; answerText: string; correctDisplay: string; correctChoiceId: string | null; correctIso2: string | null;
  chosenId: string | null; explanation: string; optionExplanation: string | null; sources: SourceRef[]; certainty: "fact" | "indicator";
}
export interface RoundItemView {
  index: number; questionId: string; type: QuestionType; presentation: Presentation; prompt: string;
  imageUrl: string | null; imageAlt: string; imageAttribution: string | null; streetview: StreetViewLocation | null;
  categoryName: string | null; difficulty: number; choices: { id: string; label: string }[]; removedChoiceIds: string[];
  reasons: string[]; dueReview: boolean; feedback: Feedback | null;
}
export interface RoundView {
  id: string; mode: SessionMode; baseMode: string; settings: PracticeSettings; timeLimitS: number | null; finished: boolean; startedAt: string;
  assignmentId: string | null; items: RoundItemView[];
}

async function ownSession(ctx: Ctx, sessionId: string): Promise<PracticeSessionRow> {
  const viewer = requireViewer(ctx);
  if (!z.string().uuid().safeParse(sessionId).success) throw notFound("A gyakorlási kör nem található.");
  const s = await ctx.store.first("practice_sessions", { id: sessionId });
  if (!s || s.user_id !== viewer.id) throw notFound("A gyakorlási kör nem található.");
  return s;
}

function buildFeedback(q: FullQuestion, _item: RoundItem, a: AttemptRow, countries: CountryRow[], regionNames: Map<string, string>, optionExplanation: string | null): Feedback {
  const correctCountry = q.countryIds.length === 1 ? q.countryIds[0] : null;
  const correctOption = q.options.find((o) => o.is_correct);
  const correctChoiceId = q.type === "country" ? correctCountry : q.type === "region" ? q.region_id : correctOption?.id ?? null;
  const chosenId = q.type === "country" ? a.chosen_country_id : q.type === "region" ? a.chosen_region_id
    : q.options.find((o) => o.label === a.answer_text)?.id ?? null;
  const display = q.type === "country" ? countries.find((c) => c.id === correctCountry)?.name_hu ?? "?" : q.type === "region" ? regionNames.get(q.region_id ?? "") ?? "?"
    : q.type === "true_false" ? ((q.correct_text ?? "").toLowerCase() === "igaz" ? "Igaz" : "Hamis") : correctOption?.label ?? q.correct_text ?? "?";
  return {
    correct: a.is_correct, timedOut: a.timed_out, answerText: a.answer_text ?? "", correctDisplay: display, correctChoiceId,
    correctIso2: q.type === "country" ? countries.find((c) => c.id === correctCountry)?.iso2 ?? null : null, chosenId,
    explanation: q.explanation, optionExplanation, sources: q.sources?.length ? q.sources : q.source_url ? [{ url: q.source_url }] : [], certainty: q.certainty
  };
}

export async function getRound(ctx: Ctx, sessionId: string): Promise<RoundView> {
  const s = await ownSession(ctx, sessionId);
  const ids = s.items.map((i) => i.question_id);
  const [qs, countries, regions, categories, attempts] = await Promise.all([
    loadFullQuestions(ctx.store, { ids }), loadCountries(ctx.store), loadRegions(ctx.store), ctx.store.list("categories"),
    ctx.store.list("attempts", { where: { session_id: s.id } })
  ]);
  const regionNames = new Map(regions.map((r) => [r.id, r.name_hu]));
  const items: RoundItemView[] = s.items.map((item, index) => {
    const q = qs.find((x) => x.id === item.question_id);
    if (!q) return null;
    const choices = item.choice_ids
      ? item.choice_ids.map((id) => ({ id, label: q.type === "region" ? regionNames.get(id) ?? "?" : countries.find((c) => c.id === id)?.name_hu ?? "?" }))
      : item.presentation === "options" ? q.options.map((o) => ({ id: o.id, label: o.label })) : [];
    const a = attempts.find((x) => x.question_id === q.id);
    return {
      index, questionId: q.id, type: q.type, presentation: item.presentation, prompt: q.prompt, imageUrl: q.image_url, imageAlt: q.image_alt,
      imageAttribution: q.image_attribution, streetview: q.streetview, categoryName: categories.find((c) => c.id === q.category_id)?.name_hu ?? null,
      difficulty: q.difficulty, choices, removedChoiceIds: (item as RoundItem & { removed?: string[] }).removed ?? [], reasons: item.reasons, dueReview: !!item.due_review,
      feedback: a ? buildFeedback(q, item, a, countries, regionNames, q.options.find((o) => o.label === a.answer_text && !o.is_correct)?.explanation ?? null) : null
    };
  }).filter((x): x is RoundItemView => x !== null);
  return {
    id: s.id, mode: s.mode, baseMode: s.settings.mode, settings: s.settings, timeLimitS: s.time_limit_s, finished: !!s.finished_at, startedAt: s.started_at,
    assignmentId: s.assignment_id, items
  };
}

/* ------------------------------------------------------------------ segítség (50/50) */

export async function useHint(ctx: Ctx, sessionId: string, index: number): Promise<{ removed: string[] }> {
  const s = await ownSession(ctx, sessionId);
  if (s.finished_at) throw badRequest("A kör már lezárult.");
  if (!s.settings.hints) throw forbidden("Ebben a körben a segítség ki van kapcsolva.");
  const item = s.items[index] as (RoundItem & { removed?: string[]; hint_used?: boolean }) | undefined;
  if (!item) throw notFound("A kérdés nem található.");
  if (item.removed) return { removed: item.removed };
  if (await ctx.store.first("attempts", { session_id: s.id, question_id: item.question_id })) throw badRequest("Erre a kérdésre már válaszoltál.");
  const [q] = await loadFullQuestions(ctx.store, { ids: [item.question_id] });
  if (!q || item.presentation !== "options") throw badRequest("Ehhez a kérdéshez nincs elérhető segítség.");
  const correct = q.type === "country" ? q.countryIds[0] : q.type === "region" ? q.region_id : q.options.find((o) => o.is_correct)?.id;
  const all = item.choice_ids ?? q.options.map((o) => o.id);
  const wrong = all.filter((id) => id !== correct);
  const removed = shuffleWith(wrong, mulberry32(hashSeed(`${s.id}:${index}`))).slice(0, Math.max(0, all.length - 2));
  const items = s.items.map((it, i) => (i === index ? { ...it, removed, hint_used: true } : it));
  await ctx.store.update("practice_sessions", { id: s.id }, { items });
  return { removed };
}

/* ------------------------------------------------------------------ válasz beküldése (szerveroldali ellenőrzés) */

export const answerSchema = z.object({
  index: z.number().int().min(0).max(100),
  answer: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("option"), optionId: z.string().uuid() }),
    z.object({ kind: z.literal("country"), countryId: z.string().uuid() }),
    z.object({ kind: z.literal("region"), regionId: z.string().uuid() }),
    z.object({ kind: z.literal("text"), text: z.string().trim().min(1).max(200) }),
    z.object({ kind: z.literal("bool"), value: z.boolean() }),
    z.object({ kind: z.literal("timeout") })
  ]),
  timeMs: z.number().min(0).max(24 * 3_600_000),
  confidence: z.number().int().min(1).max(3).nullable().optional()
});

export async function submitAnswer(ctx: Ctx, sessionId: string, raw: unknown): Promise<{ feedback: Feedback; alreadyAnswered: boolean }> {
  const input = answerSchema.parse(raw);
  const s = await ownSession(ctx, sessionId);
  const item = s.items[input.index] as (RoundItem & { hint_used?: boolean }) | undefined;
  if (!item) throw notFound("A kérdés nem található ebben a körben.");
  const [[q], countries, regions] = await Promise.all([loadFullQuestions(ctx.store, { ids: [item.question_id] }), loadCountries(ctx.store), loadRegions(ctx.store)]);
  if (!q) throw notFound("A kérdés már nem elérhető.");
  const regionNames = new Map(regions.map((r) => [r.id, r.name_hu]));

  const existing = await ctx.store.first("attempts", { session_id: s.id, question_id: q.id });
  if (existing) return { feedback: buildFeedback(q, item, existing, countries, regionNames, null), alreadyAnswered: true };
  if (s.finished_at) throw badRequest("A kör már lezárult, új válasz nem menthető.");

  const grade = gradeAnswer(q, item, input.answer as AnswerInput, { countries: countryEntities(countries), regions: regionEntities(regions) });
  if (!grade.valid) throw badRequest("Érvénytelen válasz ehhez a kérdéshez.");

  // Időkorlát: a túllépés szerveroldalon is hibának számít (2 mp hálózati türelemmel).
  const timeMs = clampTime(input.timeMs);
  const overLimit = !!s.time_limit_s && timeMs > s.time_limit_s * 1000 + 2000;
  const timedOut = grade.timedOut || overLimit;
  const correct = grade.correct && !timedOut;
  const baseMode = s.settings.mode;
  let attempt: AttemptRow;
  try {
    [attempt] = await ctx.store.insert("attempts", {
      session_id: s.id, user_id: s.user_id, question_id: q.id, expected_country_id: q.countryIds.length === 1 ? q.countryIds[0] : null,
      chosen_country_id: grade.chosenCountryId, chosen_region_id: grade.chosenRegionId, answer_text: grade.answerText, is_correct: correct,
      time_ms: timeMs, confidence: input.confidence ?? null, mode: baseMode, presentation: item.presentation, timed_out: timedOut, created_at: ctx.now.toISOString()
    });
  } catch (e) {
    const again = await ctx.store.first("attempts", { session_id: s.id, question_id: q.id });
    if (again) return { feedback: buildFeedback(q, item, again, countries, regionNames, null), alreadyAnswered: true };
    throw e;
  }

  const prev = await ctx.store.first("user_question_progress", { user_id: s.user_id, question_id: q.id });
  // segítséggel adott helyes válasz nem „biztos tudás”: szerencsés találatként kezeljük
  const confidence = item.hint_used ? 1 : input.confidence ?? null;
  const next = nextProgress(prev, { correct, confidence, timedOut }, ctx.now);
  await ctx.store.upsert("user_question_progress", { user_id: s.user_id, question_id: q.id, ...next }, ["user_id", "question_id"]);

  return { feedback: buildFeedback(q, item, attempt, countries, regionNames, grade.optionExplanation), alreadyAnswered: false };
}

/* ------------------------------------------------------------------ lezárás és összegzés */

export interface RoundSummary { total: number; answered: number; correct: number; accuracy: number; avgTimeMs: number; lucky: number; timeouts: number }

export async function finishRound(ctx: Ctx, sessionId: string): Promise<RoundSummary> {
  const s = await ownSession(ctx, sessionId);
  if (!s.finished_at) await ctx.store.update("practice_sessions", { id: s.id, finished_at: null }, { finished_at: ctx.now.toISOString() });
  return summarizeRound(ctx, s);
}

export async function summarizeRound(ctx: Ctx, s: PracticeSessionRow): Promise<RoundSummary> {
  const attempts = await ctx.store.list("attempts", { where: { session_id: s.id } });
  const correct = attempts.filter((a) => a.is_correct).length;
  return {
    total: s.items.length, answered: attempts.length, correct, accuracy: attempts.length ? correct / attempts.length : 0,
    avgTimeMs: attempts.length ? attempts.reduce((x, a) => x + a.time_ms, 0) / attempts.length : 0,
    lucky: attempts.filter((a) => a.is_correct && a.confidence === 1).length, timeouts: attempts.filter((a) => a.timed_out).length
  };
}

export async function recentSessions(ctx: Ctx, limit = 10) {
  const viewer = requireViewer(ctx);
  const sessions = await ctx.store.list("practice_sessions", { where: { user_id: viewer.id }, order: [{ col: "started_at", asc: false }], limit });
  return Promise.all(sessions.map(async (s) => ({ id: s.id, mode: s.mode, baseMode: s.settings.mode, startedAt: s.started_at, finished: !!s.finished_at, ...(await summarizeRound(ctx, s)) })));
}
