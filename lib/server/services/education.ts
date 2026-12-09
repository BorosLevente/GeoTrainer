import { z } from "zod";
import { classSummary, generateInviteCode, normalizeInviteCode, toCsv, type AssignmentResult } from "@/lib/engine/education";
import { isTeacher } from "@/lib/permissions";
import { PRACTICE_MODES, type ClassRow } from "@/types/domain";
import { AppError, badRequest, forbidden, notFound } from "../errors";
import { audit, requireRegistered, type Ctx } from "./context";
import { roundRequestSchema } from "./practice";

/**
 * Tanár–diák modul (Phase 7). Adatvédelmi szabály: a tanár KIZÁRÓLAG a saját osztályai tagjainak az adott osztályban
 * kiosztott feladatokra adott eredményeit látja (a diák egyéb gyakorlását nem); a diák csak a saját eredményét.
 */
async function ownClass(ctx: Ctx, classId: string): Promise<ClassRow> {
  const v = requireRegistered(ctx);
  if (!z.string().uuid().safeParse(classId).success) throw notFound("Az osztály nem található.");
  const c = await ctx.store.first("classes", { id: classId });
  if (!c || c.teacher_id !== v.id) throw notFound("Az osztály nem található.");
  return c;
}

export async function createClass(ctx: Ctx, raw: unknown) {
  const v = requireRegistered(ctx);
  if (!isTeacher(v)) throw forbidden("Osztályt csak tanári szereppel lehet létrehozni (Beállítások → Tanári funkciók).");
  const { name } = z.object({ name: z.string().trim().min(1, "Add meg az osztály nevét").max(80) }).parse(raw);
  for (let i = 0; i < 5; i++) {
    const code = generateInviteCode();
    if (await ctx.store.first("classes", { invite_code: code })) continue;
    const [row] = await ctx.store.insert("classes", { teacher_id: v.id, name, invite_code: code, created_at: ctx.now.toISOString() });
    return row;
  }
  throw new AppError(500, "Nem sikerült egyedi meghívókódot generálni. Próbáld újra.");
}

export async function listClasses(ctx: Ctx) {
  const v = requireRegistered(ctx);
  const [teaching, memberships] = await Promise.all([
    ctx.store.list("classes", { where: { teacher_id: v.id }, order: [{ col: "created_at", asc: false }] }),
    ctx.store.list("class_members", { where: { user_id: v.id } })
  ]);
  const joined = memberships.length ? await ctx.store.list("classes", { where: { id: { in: memberships.map((m) => m.class_id) } } }) : [];
  const counts = teaching.length ? await ctx.store.list("class_members", { where: { class_id: { in: teaching.map((c) => c.id) } } }) : [];
  const teachers = joined.length ? await ctx.store.list("profiles", { where: { id: { in: joined.map((c) => c.teacher_id) } } }) : [];
  return {
    teaching: teaching.map((c) => ({ ...c, members: counts.filter((m) => m.class_id === c.id).length })),
    joined: joined.map((c) => ({ id: c.id, name: c.name, teacherName: teachers.find((t) => t.id === c.teacher_id)?.display_name ?? "Tanár", is_archived: c.is_archived }))
  };
}

export async function joinClass(ctx: Ctx, raw: unknown) {
  const v = requireRegistered(ctx);
  const code = normalizeInviteCode(z.object({ code: z.string().min(4).max(20) }).parse(raw).code);
  const c = await ctx.store.first("classes", { invite_code: code });
  if (!c || c.is_archived) throw notFound("Érvénytelen vagy lejárt meghívókód.");
  if (c.teacher_id === v.id) throw badRequest("A saját osztályodhoz nem csatlakozhatsz diákként.");
  await ctx.store.upsert("class_members", { class_id: c.id, user_id: v.id, joined_at: ctx.now.toISOString() }, ["class_id", "user_id"], { ignoreDuplicates: true });
  return { classId: c.id, name: c.name };
}

export async function leaveClass(ctx: Ctx, classId: string) {
  const v = requireRegistered(ctx);
  await ctx.store.remove("class_members", { class_id: classId, user_id: v.id });
}

export async function removeMember(ctx: Ctx, classId: string, userId: string) {
  await ownClass(ctx, classId);
  await ctx.store.remove("class_members", { class_id: classId, user_id: userId });
  await audit(ctx, "class.remove_member", "class", classId, { user: userId });
}

export async function updateClass(ctx: Ctx, classId: string, raw: unknown) {
  await ownClass(ctx, classId);
  const p = z.object({ name: z.string().trim().min(1).max(80).optional(), is_archived: z.boolean().optional(), regenerateCode: z.boolean().optional() }).parse(raw);
  const patch: Partial<ClassRow> = {};
  if (p.name) patch.name = p.name;
  if (p.is_archived !== undefined) patch.is_archived = p.is_archived;
  if (p.regenerateCode) patch.invite_code = generateInviteCode();
  await ctx.store.update("classes", { id: classId }, patch);
}

export async function deleteClass(ctx: Ctx, classId: string) {
  await ownClass(ctx, classId);
  await ctx.store.remove("classes", { id: classId });
  await audit(ctx, "class.delete", "class", classId);
}

export const assignmentSchema = z.object({
  title: z.string().trim().min(1, "Add meg a feladat címét").max(120),
  dueAt: z.string().datetime({ offset: true }).nullable().optional(),
  settings: roundRequestSchema.refine((s) => (PRACTICE_MODES as readonly string[]).includes(s.mode), "Érvénytelen mód")
});

export async function createAssignment(ctx: Ctx, classId: string, raw: unknown) {
  const v = requireRegistered(ctx);
  await ownClass(ctx, classId);
  const a = assignmentSchema.parse(raw);
  const [row] = await ctx.store.insert("assignments", { class_id: classId, title: a.title, due_at: a.dueAt ?? null, settings: a.settings as never, created_by: v.id, created_at: ctx.now.toISOString() });
  return row;
}

export async function deleteAssignment(ctx: Ctx, assignmentId: string) {
  const a = await ctx.store.first("assignments", { id: assignmentId });
  if (!a) throw notFound("A feladat nem található.");
  await ownClass(ctx, a.class_id);
  await ctx.store.remove("assignments", { id: assignmentId });
}

/** Egy diák eredménye egy feladatra: a legjobb LEZÁRT kísérlet (ha nincs, a legutóbbi folyamatban lévő). */
async function resultFor(ctx: Ctx, assignmentId: string, userId: string, name: string): Promise<AssignmentResult> {
  const sessions = await ctx.store.list("practice_sessions", { where: { assignment_id: assignmentId, user_id: userId } });
  let best: AssignmentResult = { userId, name, finished: false, total: 0, correct: 0, avgTimeMs: 0, finishedAt: null };
  for (const s of sessions) {
    const at = await ctx.store.list("attempts", { where: { session_id: s.id } });
    const r: AssignmentResult = { userId, name, finished: !!s.finished_at, total: at.length, correct: at.filter((x) => x.is_correct).length, avgTimeMs: at.length ? at.reduce((x, y) => x + y.time_ms, 0) / at.length : 0, finishedAt: s.finished_at };
    const score = (x: AssignmentResult) => (x.finished ? 1000 : 0) + (x.total ? x.correct / x.total : 0);
    if (score(r) > score(best)) best = r;
  }
  return best;
}

export async function classDetail(ctx: Ctx, classId: string) {
  const v = requireRegistered(ctx);
  if (!z.string().uuid().safeParse(classId).success) throw notFound("Az osztály nem található.");
  const c = await ctx.store.first("classes", { id: classId });
  if (!c) throw notFound("Az osztály nem található.");
  const isOwner = c.teacher_id === v.id;
  const member = await ctx.store.first("class_members", { class_id: classId, user_id: v.id });
  if (!isOwner && !member) throw notFound("Az osztály nem található.");
  const assignments = await ctx.store.list("assignments", { where: { class_id: classId }, order: [{ col: "created_at", asc: false }] });
  if (!isOwner) {
    const mine = await Promise.all(assignments.map(async (a) => ({ ...a, myResult: await resultFor(ctx, a.id, v.id, v.displayName) })));
    return { role: "student" as const, class: { id: c.id, name: c.name }, assignments: mine };
  }
  const members = await ctx.store.list("class_members", { where: { class_id: classId } });
  const profiles = members.length ? await ctx.store.list("profiles", { where: { id: { in: members.map((m) => m.user_id) } } }) : [];
  const nameOf = (id: string) => profiles.find((p) => p.id === id)?.display_name ?? "Diák";
  const withResults = await Promise.all(assignments.map(async (a) => {
    const results = await Promise.all(members.map((m) => resultFor(ctx, a.id, m.user_id, nameOf(m.user_id))));
    return { ...a, results, summary: classSummary(results) };
  }));
  return { role: "teacher" as const, class: c, members: members.map((m) => ({ userId: m.user_id, name: nameOf(m.user_id), joinedAt: m.joined_at })), assignments: withResults };
}

export async function exportClassCsv(ctx: Ctx, classId: string): Promise<string> {
  const d = await classDetail(ctx, classId);
  if (d.role !== "teacher") throw forbidden();
  const rows: unknown[][] = [];
  for (const a of d.assignments) for (const r of a.results) {
    rows.push([d.class.name, a.title, a.due_at ?? "", r.name, r.finished ? "kész" : r.total ? "folyamatban" : "nem kezdte el", r.total, r.correct, r.total ? Math.round((r.correct / r.total) * 100) : "", r.total ? (r.avgTimeMs / 1000).toFixed(1) : "", r.finishedAt ?? ""]);
  }
  await audit(ctx, "class.export_csv", "class", classId, { rows: rows.length });
  return toCsv(["Osztály", "Feladat", "Határidő", "Diák", "Állapot", "Válaszok", "Helyes", "Pontosság (%)", "Átl. idő (mp)", "Befejezve"], rows);
}
