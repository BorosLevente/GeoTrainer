import { z } from "zod";
import { APPROVAL_CHECKLIST, canTransition, findDuplicates, questionDraftSchema, type ModerationAction } from "@/lib/engine/moderation";
import { normalizeText } from "@/lib/practice/normalize";
import { isAdmin, isModerator } from "@/lib/permissions";
import type { QuestionRow, QuestionStatus, ReportReason } from "@/types/domain";
import { AppError, badRequest, forbidden, notFound } from "../errors";
import { loadFullQuestions, type FullQuestion } from "./catalog";
import { appSetting, audit, requireModerator, requireRegistered, requireViewer, type Ctx } from "./context";

/** A helyes válasz kulcsa a duplikáció-vizsgálathoz. */
function answerKey(q: { type: string; country_ids?: string[]; countryIds?: string[]; region_id?: string | null; correct_text?: string | null; options?: { label: string; is_correct: boolean }[] }): string {
  const cids = q.country_ids ?? q.countryIds ?? [];
  if (q.type === "country") return `c:${cids[0] ?? ""}`;
  if (q.type === "region") return `r:${q.region_id ?? ""}`;
  if (q.type === "multiple_choice") return `o:${normalizeText(q.options?.find((o) => o.is_correct)?.label ?? "")}`;
  return `t:${normalizeText(q.correct_text ?? "")}`;
}

async function duplicateHits(ctx: Ctx, draft: z.infer<typeof questionDraftSchema>, id?: string) {
  const all = await loadFullQuestions(ctx.store);
  return findDuplicates({ prompt: draft.prompt, type: draft.type, answerKey: answerKey(draft), id },
    all.map((q) => ({ id: q.id, prompt: q.prompt, type: q.type, answerKey: answerKey(q), status: q.status })));
}

/**
 * Kérdés mentése (beküldés vázlatként, saját vázlat szerkesztése, ill. moderátori szerkesztés).
 * - Beküldő: csak saját draft/rejected kérdést szerkeszthet; a nem kizárólagos felhasználási engedély (license_grant) kötelező.
 * - Moderátor/admin: bármely kérdést szerkesztheti; jóváhagyott kérdés szerkesztése új verziót jelent (version+1), auditálva.
 */
export async function saveQuestion(ctx: Ctx, raw: unknown, id?: string): Promise<{ id: string; duplicates: Awaited<ReturnType<typeof duplicateHits>> }> {
  const viewer = requireRegistered(ctx);
  if (!isModerator(viewer) && !(await appSetting(ctx.store, "community_submissions_enabled", true))) throw forbidden("A közösségi kérdésbeküldés jelenleg ki van kapcsolva.");
  const d = questionDraftSchema.parse(raw);
  const mod = isModerator(viewer);
  if (!mod && !d.license_grant) throw badRequest("A beküldéshez el kell fogadnod a felhasználási engedélyt (a szerzőség nálad marad).");
  if (d.type === "region") {
    const r = await ctx.store.first("regions", { id: d.region_id! });
    if (!r || r.country_id !== d.country_ids[0]) throw badRequest("A régió nem a megadott országhoz tartozik.");
  }
  for (const cid of d.country_ids) if (!(await ctx.store.first("countries", { id: cid }))) throw badRequest("Ismeretlen ország.");
  if (!(await ctx.store.first("categories", { id: d.category_id }))) throw badRequest("Ismeretlen kategória.");

  let existing: QuestionRow | null = null;
  if (id) {
    existing = await ctx.store.first("questions", { id });
    if (!existing) throw notFound("A kérdés nem található.");
    const own = existing.submitted_by === viewer.id;
    if (!mod && (!own || !["draft", "rejected"].includes(existing.status))) throw forbidden("Csak a saját vázlatodat vagy elutasított kérdésedet szerkesztheted.");
  }
  const duplicates = await duplicateHits(ctx, d, id);

  const fields: Partial<QuestionRow> = {
    type: d.type, prompt: d.prompt, category_id: d.category_id, difficulty: d.difficulty, certainty: d.certainty,
    region_id: d.type === "region" ? d.region_id ?? null : null,
    correct_text: d.type === "true_false" ? (d.correct_text ?? "").toLowerCase() : d.type === "text" ? d.correct_text ?? null : null,
    accepted_answers: d.type === "text" || d.type === "country" ? d.accepted_answers : [],
    explanation: d.explanation, sources: d.sources, source_url: d.sources[0]?.url ?? null,
    image_url: d.image_url || null, image_alt: d.image_alt ?? "", media_license: d.media_license ?? null,
    streetview: d.streetview ? { ...d.streetview, ...(existing?.streetview?.pano_id && existing.streetview.lat === d.streetview.lat && existing.streetview.lng === d.streetview.lng ? { pano_id: existing.streetview.pano_id } : {}) } : null, location_key: d.streetview ? `${d.streetview.lat.toFixed(3)},${d.streetview.lng.toFixed(3)}` : null,
    tags: d.tags, license_grant: d.license_grant || !!existing?.license_grant
  };
  let qid: string;
  if (existing) {
    const bump = existing.status === "approved";
    await ctx.store.update("questions", { id: existing.id }, { ...fields, version: existing.version + (bump ? 1 : 0), status: existing.status === "rejected" && !mod ? "draft" : existing.status });
    qid = existing.id;
    await ctx.store.remove("question_countries", { question_id: qid });
    await ctx.store.remove("question_options", { question_id: qid });
    if (mod) await audit(ctx, "question.edit", "question", qid, { version: existing.version + (bump ? 1 : 0), status: existing.status });
  } else {
    const [row] = await ctx.store.insert("questions", { ...fields, status: "draft", submitted_by: viewer.id, created_at: ctx.now.toISOString(), updated_at: ctx.now.toISOString() });
    qid = row.id;
  }
  if (d.country_ids.length) await ctx.store.insert("question_countries", [...new Set(d.country_ids)].map((country_id) => ({ question_id: qid, country_id })));
  if (d.type === "multiple_choice") {
    await ctx.store.insert("question_options", d.options.map((o, i) => ({ question_id: qid, label: o.label, is_correct: o.is_correct, position: i, explanation: o.explanation ?? null })));
  }
  return { id: qid, duplicates };
}

export const transitionSchema = z.object({
  action: z.enum(["submit", "approve", "reject", "archive", "restore", "withdraw"]),
  note: z.string().trim().max(1000).optional(),
  checklist: z.record(z.string(), z.boolean()).optional()
});

export async function transitionQuestion(ctx: Ctx, id: string, raw: unknown): Promise<{ status: QuestionStatus }> {
  const viewer = requireRegistered(ctx);
  const { action, note, checklist } = transitionSchema.parse(raw);
  const [q] = await loadFullQuestions(ctx.store, { ids: [id] });
  if (!q) throw notFound("A kérdés nem található.");
  const res = canTransition(action as ModerationAction, q, { id: viewer.id, isModerator: isModerator(viewer), isAdmin: isAdmin(viewer) });
  if (!res.ok) throw forbidden(res.reason);
  if (action === "submit") {
    const dup = (await duplicateHits(ctx, { ...q, country_ids: q.countryIds, sources: q.sources, options: q.options } as never, q.id)).filter((h) => h.level === "duplicate");
    if (dup.length) throw new AppError(409, `Nagyon hasonló kérdés már létezik: „${dup[0].prompt.slice(0, 80)}…”. Fogalmazd át, vagy válassz más témát.`, "duplicate", dup);
    if (!q.sources?.length) throw badRequest("Legalább egy forrás kötelező.");
  }
  if (action === "approve") {
    const missing = APPROVAL_CHECKLIST.filter((c) => !checklist?.[c.key]);
    if (missing.length) throw badRequest(`Jóváhagyás előtt erősítsd meg: ${missing.map((m) => m.label).join("; ")}.`);
    if (q.streetview && !q.streetview.pano_id) throw badRequest("Street View-kérdés csak sikeres lefedettség-ellenőrzés után hagyható jóvá.");
  }
  if (action === "reject" && !note) throw badRequest("Elutasításnál add meg az okát (a beküldő látja).");
  const patch: Partial<QuestionRow> = { status: res.to };
  if (action === "approve" || action === "reject") Object.assign(patch, { reviewed_by: viewer.id, reviewed_at: ctx.now.toISOString(), review_note: note ?? null });
  await ctx.store.update("questions", { id }, patch);
  if (["approve", "reject", "archive", "restore"].includes(action)) await audit(ctx, `question.${action}`, "question", id, { from: q.status, to: res.to, note: note ?? null });
  return { status: res.to };
}

export interface QuestionListItem { id: string; prompt: string; type: string; status: QuestionStatus; version: number; difficulty: number; submitted_by: string | null; submitterName: string | null; updated_at: string; review_note: string | null; countryIds: string[]; openReports: number }

export async function listQuestions(ctx: Ctx, filter: { scope: "mine" | "moderation"; status?: QuestionStatus | "all"; q?: string }): Promise<QuestionListItem[]> {
  const viewer = requireViewer(ctx);
  if (filter.scope === "moderation") requireModerator(ctx);
  const where: Record<string, unknown> = {};
  if (filter.scope === "mine") where.submitted_by = viewer.id;
  if (filter.status && filter.status !== "all") where.status = filter.status;
  const [rows, qc, profiles, reports] = await Promise.all([
    ctx.store.list("questions", { where: where as never, order: [{ col: "updated_at", asc: false }] }), ctx.store.list("question_countries"),
    filter.scope === "moderation" ? ctx.store.list("profiles") : Promise.resolve([]), ctx.store.list("question_reports", { where: { status: "open" } })
  ]);
  const term = filter.q ? normalizeText(filter.q) : "";
  return rows.filter((r) => !term || normalizeText(r.prompt).includes(term)).slice(0, 500).map((r) => ({
    id: r.id, prompt: r.prompt, type: r.type, status: r.status, version: r.version, difficulty: r.difficulty, submitted_by: r.submitted_by,
    submitterName: profiles.find((p) => p.id === r.submitted_by)?.display_name ?? null, updated_at: r.updated_at, review_note: r.review_note,
    countryIds: qc.filter((x) => x.question_id === r.id).map((x) => x.country_id), openReports: reports.filter((x) => x.question_id === r.id).length
  }));
}

/** Teljes kérdés (helyes válasszal) – csak a beküldőnek vagy moderátornak. */
export async function getQuestionDetail(ctx: Ctx, id: string): Promise<FullQuestion & { duplicates: Awaited<ReturnType<typeof duplicateHits>> }> {
  const viewer = requireViewer(ctx);
  if (!z.string().uuid().safeParse(id).success) throw notFound("A kérdés nem található.");
  const [q] = await loadFullQuestions(ctx.store, { ids: [id] });
  if (!q) throw notFound("A kérdés nem található.");
  if (!isModerator(viewer) && q.submitted_by !== viewer.id) throw notFound("A kérdés nem található.");
  const duplicates = await duplicateHits(ctx, { ...q, country_ids: q.countryIds } as never, q.id);
  return { ...q, duplicates };
}

/* ------------------------------------------------------------------ jelentések */

export const reportSchema = z.object({
  questionId: z.string().uuid(),
  reason: z.enum(["incorrect", "ambiguous", "license", "duplicate", "abuse", "other"]),
  details: z.string().trim().max(1000).default("")
});

export async function reportQuestion(ctx: Ctx, raw: unknown): Promise<{ id: string }> {
  const viewer = requireViewer(ctx);
  const r = reportSchema.parse(raw);
  if (!(await ctx.store.first("questions", { id: r.questionId }))) throw notFound("A kérdés nem található.");
  const dup = await ctx.store.first("question_reports", { question_id: r.questionId, reporter_id: viewer.id, status: "open" });
  if (dup) return { id: dup.id };
  const [row] = await ctx.store.insert("question_reports", { question_id: r.questionId, reporter_id: viewer.id, reason: r.reason as ReportReason, details: r.details, created_at: ctx.now.toISOString() });
  return { id: row.id };
}

export async function listReports(ctx: Ctx, status: "open" | "resolved" | "dismissed" | "all" = "open") {
  requireModerator(ctx);
  const [reports, qs, profiles] = await Promise.all([
    ctx.store.list("question_reports", { where: status === "all" ? undefined : { status }, order: [{ col: "created_at", asc: false }], limit: 300 }),
    ctx.store.list("questions"), ctx.store.list("profiles")
  ]);
  return reports.map((r) => ({ ...r, questionPrompt: qs.find((q) => q.id === r.question_id)?.prompt ?? "?", questionStatus: qs.find((q) => q.id === r.question_id)?.status ?? null, reporterName: profiles.find((p) => p.id === r.reporter_id)?.display_name ?? null }));
}

export async function resolveReport(ctx: Ctx, id: string, raw: unknown): Promise<void> {
  const viewer = requireModerator(ctx);
  const { action } = z.object({ action: z.enum(["dismiss", "resolve", "archive_question"]) }).parse(raw);
  const r = await ctx.store.first("question_reports", { id });
  if (!r) throw notFound("A jelentés nem található.");
  if (action === "archive_question") {
    const q = await ctx.store.first("questions", { id: r.question_id });
    if (q && q.status !== "archived") { await ctx.store.update("questions", { id: q.id }, { status: "archived" }); await audit(ctx, "question.archive", "question", q.id, { via: "report", report: id }); }
  }
  await ctx.store.update("question_reports", { id }, { status: action === "dismiss" ? "dismissed" : "resolved", resolved_by: viewer.id, resolved_at: ctx.now.toISOString() });
  await audit(ctx, `report.${action}`, "question_report", id, { question: r.question_id });
}

/* ------------------------------------------------------------------ Street View-lefedettség ellenőrzése */

export interface CoverageChecker { readonly name: "google" | "mock"; checkCoverage(lat: number, lng: number, radiusM?: number): Promise<{ status: string; panoId?: string; message?: string; date?: string | null }> }

/** Moderátori művelet: a kérdés helyszínének ellenőrzése a hivatalos API-val; siker esetén a panoráma-azonosító rögzül. */
export async function verifyStreetView(ctx: Ctx, id: string, provider: CoverageChecker) {
  requireModerator(ctx);
  const q = await ctx.store.first("questions", { id });
  if (!q?.streetview) throw badRequest("A kérdéshez nincs Street View-helyszín.");
  const res = await provider.checkCoverage(q.streetview.lat, q.streetview.lng);
  if (res.status === "OK" && res.panoId) {
    await ctx.store.update("questions", { id }, { streetview: { ...q.streetview, pano_id: res.panoId } });
  }
  await audit(ctx, "streetview.verify", "question", id, { provider: provider.name, status: res.status, date: res.date ?? null });
  return res;
}
