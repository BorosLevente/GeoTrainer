import { describe, expect, it } from "vitest";
import { countryId } from "@/lib/seed/build";
import { DEMO_ACCOUNTS, DEMO_CLASS_CODE, demoUserId } from "@/lib/seed/demo";
import { saveQuestion, transitionQuestion, listQuestions, getQuestionDetail, reportQuestion, resolveReport } from "@/lib/server/services/questions";
import { classDetail, createAssignment, createClass, exportClassCsv, joinClass, removeMember } from "@/lib/server/services/education";
import { adminCreate, adminDelete, listAudit, setSetting, setUserRole } from "@/lib/server/services/admin";
import { exportMyData, leaderboard, loadInsights, updateSettings } from "@/lib/server/services/insights";
import { createRound, getRound, submitAnswer } from "@/lib/server/services/practice";
import { demoGuest, demoLogin, demoRegister, demoResolve, demoLogout } from "@/lib/server/auth/demo";
import { askAssistant, type ModelCaller } from "@/lib/server/ai/assistant";
import { AppError } from "@/lib/server/errors";
import { ctxFor, freshStore, newUser } from "./helpers/ctx";
import type { MemoryStore } from "@/lib/server/store/memory";

const NOW = new Date("2026-06-01T10:00:00Z");
async function status(p: Promise<unknown>): Promise<number> { try { await p; return 200; } catch (e) { if (e instanceof AppError) return e.status; if ((e as { name?: string }).name === "ZodError") return 400; throw e; } }
const anyCategory = async (store: MemoryStore) => (await store.list("categories"))[0].id;
const draft = async (store: MemoryStore, over: Record<string, unknown> = {}) => ({
  type: "multiple_choice", prompt: `Tesztkérdés egyedi szöveggel ${Math.random().toString(36).slice(2)}?`, category_id: await anyCategory(store), difficulty: 1, certainty: "fact",
  country_ids: [countryId("HU")], explanation: "Ez egy kellően hosszú, oktatási értékű magyarázat.", sources: [{ url: "https://example.org/forras" }],
  options: [{ label: "Első", is_correct: true }, { label: "Második", is_correct: false }], license_grant: true, ...over
});
const CHECK = { verified: true, unambiguous: true, educational: true, sources: true, media: true, duplicate: true, tags: true };

describe("moderációs munkafolyamat", () => {
  it("diák beküld → moderátor jóváhagy; a saját beküldést nem hagyhatja jóvá; csak a jóváhagyott kerül gyakorlásba", async () => {
    const store = freshStore();
    const student = await ctxFor(store, "student"), mod = await ctxFor(store, "moderator");
    const { id } = await saveQuestion(student, await draft(store));
    expect((await store.first("questions", { id }))!.status).toBe("draft");
    await transitionQuestion(student, id, { action: "submit" });
    expect(await status(transitionQuestion(student, id, { action: "approve", checklist: CHECK }))).toBe(403);
    expect(await status(transitionQuestion(mod, id, { action: "approve" }))).toBe(400); // ellenőrzőlista hiányzik
    await transitionQuestion(mod, id, { action: "approve", checklist: CHECK });
    expect((await store.first("questions", { id }))!.status).toBe("approved");
    expect((await listAudit(await ctxFor(store, "admin"))).some((l) => l.action === "question.approve" && l.entity_id === id)).toBe(true);

    const own = await saveQuestion(mod, await draft(store));
    await store.update("questions", { id: own.id }, { submitted_by: mod.viewer!.id, status: "pending_review" });
    expect(await status(transitionQuestion(mod, own.id, { action: "approve", checklist: CHECK }))).toBe(403);
  });
  it("elutasítás indok nélkül nem megy; idegen vázlat nem látható és nem szerkeszthető", async () => {
    const store = freshStore();
    const student = await ctxFor(store, "student"), mod = await ctxFor(store, "moderator");
    const other = { store, viewer: await newUser(store, crypto.randomUUID()), now: NOW };
    const { id } = await saveQuestion(student, await draft(store));
    await transitionQuestion(student, id, { action: "submit" });
    expect(await status(transitionQuestion(mod, id, { action: "reject" }))).toBe(400);
    expect(await status(getQuestionDetail(other, id))).toBe(404);
    expect(await status(saveQuestion(other, await draft(store), id))).toBe(403);
    expect(await status(listQuestions(student, { scope: "moderation" }))).toBe(403);
  });
  it("licencengedély nélkül nem küldhető be; vendég nem küldhet be", async () => {
    const store = freshStore();
    expect(await status(saveQuestion(await ctxFor(store, "student"), await draft(store, { license_grant: false })))).toBe(400);
    const guest = { store, viewer: await newUser(store, crypto.randomUUID(), { isGuest: true }), now: NOW };
    expect([401, 403]).toContain(await status(saveQuestion(guest, await draft(store))));
  });
  it("hibajelentés: bárki jelenthet, csak moderátor zárhatja le", async () => {
    const store = freshStore();
    const q = (await store.list("questions", { where: { status: "approved" }, limit: 1 }))[0];
    const { id } = await reportQuestion(await ctxFor(store, "student"), { questionId: q.id, reason: "incorrect", details: "Szerintem rossz a válasz." });
    expect(await status(resolveReport(await ctxFor(store, "student"), id, { action: "resolve" }))).toBe(403);
    await resolveReport(await ctxFor(store, "moderator"), id, { action: "resolve" });
    expect((await store.first("question_reports", { id }))!.status).toBe("resolved");
  });
});

describe("osztályok – adatvédelem", () => {
  it("csak tanár hozhat létre osztályt; diák kóddal csatlakozik", async () => {
    const store = freshStore();
    expect(await status(createClass(await ctxFor(store, "student"), { name: "X" }))).toBe(403);
    const c = await createClass(await ctxFor(store, "teacher"), { name: "8.B" });
    const stranger = { store, viewer: await newUser(store, crypto.randomUUID()), now: NOW };
    await joinClass(stranger, { code: c.invite_code.toLowerCase() });
    expect((await classDetail(stranger, c.id)).role).toBe("student");
  });
  it("diák nem látja társai eredményét; kívülálló nem látja az osztályt; idegen tanár nem exportálhat", async () => {
    const store = freshStore();
    const teacher = await ctxFor(store, "teacher"), student = await ctxFor(store, "student");
    const cls = (await store.first("classes", { invite_code: DEMO_CLASS_CODE }))!;
    await createAssignment(teacher, cls.id, { title: "Balkán", settings: { mode: "clue", count: 5 } });
    const d = await classDetail(student, cls.id);
    expect(d.role).toBe("student");
    expect(JSON.stringify(d)).not.toMatch(/"results"|"members"/);
    const outsider = { store, viewer: await newUser(store, crypto.randomUUID()), now: NOW };
    expect(await status(classDetail(outsider, cls.id))).toBe(404);
    const otherTeacher = { store, viewer: await newUser(store, crypto.randomUUID(), { appRoles: ["teacher"] }), now: NOW };
    expect(await status(exportClassCsv(otherTeacher, cls.id))).toBe(404);
    expect(await status(removeMember(student, cls.id, demoUserId("student")))).toBe(404);
    const csv = await exportClassCsv(teacher, cls.id);
    expect(csv).toContain("Demo Diák"); expect(csv).toContain("Balkán");
  });
});

describe("adminisztráció", () => {
  it("nem admin semmit; admin tartalmat hoz létre (validálva), szerepet ad, beállít – auditálva", async () => {
    const store = freshStore();
    const admin = await ctxFor(store, "admin"), mod = await ctxFor(store, "moderator");
    expect(await status(adminCreate(mod, "categories", { slug: "teszt", name_hu: "Teszt" }))).toBe(403);
    expect(await status(adminCreate(admin, "categories", { slug: "Rossz Slug", name_hu: "Teszt" }))).toBe(400);
    const row = await adminCreate(admin, "categories", { slug: "teszt-kat", name_hu: "Teszt" }) as { id: string };
    await adminDelete(admin, "categories", row.id);
    expect(await status(setUserRole(mod, demoUserId("student"), { role: "moderator", grant: true }))).toBe(403);
    await setUserRole(admin, demoUserId("student"), { role: "moderator", grant: true });
    expect(await store.first("user_roles", { user_id: demoUserId("student"), role: "moderator" })).toBeTruthy();
    await setSetting(admin, { key: "leaderboard_enabled", value: false });
    const actions = (await listAudit(admin)).map((l) => l.action);
    expect(actions).toEqual(expect.arrayContaining(["role.grant", "setting.update"]));
  });
});

describe("tanulói elemzés és GDPR-export", () => {
  it("a statisztika a tárolt válaszokból áll; a ranglista opt-in; az export csak saját adatot ad", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const before = await loadInsights(ctx);
    const r = await createRound(ctx, { mode: "clue", count: 3 }, { mapsAvailable: false });
    const view = await getRound(ctx, r.sessionId);
    for (const it of view.items) {
      const answer = it.type === "country" ? { kind: "country", countryId: it.choices[0].id } : it.presentation === "true_false" ? { kind: "bool", value: true } : it.choices?.length ? { kind: "option", optionId: it.choices[0].id } : { kind: "text", text: "x" };
      await submitAnswer(ctx, r.sessionId, { index: it.index, answer, timeMs: 3000 });
    }
    const after = await loadInsights(ctx);
    expect(after.analytics.overview.total).toBe(before.analytics.overview.total + 3);
    await setSetting(await ctxFor(store, "admin"), { key: "leaderboard_enabled", value: true });
    const lb = await leaderboard(ctx);
    expect(lb.rows.some((x) => x.isMe)).toBe(false);
    await updateSettings(ctx, { leaderboardOptIn: true });
    expect((await leaderboard(ctx)).rows.some((x) => x.isMe)).toBe(true);
    const exp = await exportMyData(ctx);
    expect(exp.attempts.every((a) => a.user_id === ctx.viewer!.id)).toBe(true);
    expect(JSON.stringify(exp)).not.toMatch(/password_hash/);
  });
});

describe("demo hitelesítés", () => {
  it("bejelentkezés, azonos hiba ismeretlen e-mailre és rossz jelszóra, kijelentkezés", async () => {
    const store = freshStore();
    const acc = DEMO_ACCOUNTS[3];
    const { token } = await demoLogin(store, { email: acc.email, password: acc.password }, NOW);
    expect((await demoResolve(store, token, NOW))?.userId).toBe(demoUserId("student"));
    const e1 = await demoLogin(store, { email: acc.email, password: "rossz" }, NOW).catch((e) => e.message);
    const e2 = await demoLogin(store, { email: "nincs@x.hu", password: "rossz" }, NOW).catch((e) => e.message);
    expect(e1).toBe(e2);
    expect(JSON.stringify(await store.list("demo_sessions"))).not.toContain(token); // csak hash tárolódik
    await demoLogout(store, token);
    expect(await demoResolve(store, token, NOW)).toBeNull();
    expect(await demoResolve(store, token, new Date(NOW.getTime() + 31 * 86_400_000))).toBeNull();
  });
  it("vendég → regisztráció megtartja az eredményeket", async () => {
    const store = freshStore();
    const g = await demoGuest(store, NOW);
    await store.insert("favorites", { user_id: g.userId, clue_id: (await store.list("clues", { limit: 1 }))[0].id });
    const r = await demoRegister(store, { displayName: "Új Felhasználó", email: "uj@example.org", password: "hosszujelszo1" }, NOW, g.userId);
    expect(r).toMatchObject({ userId: g.userId, transferred: true });
    expect((await store.first("profiles", { id: g.userId }))!.is_guest).toBe(false);
    expect(await store.list("favorites", { where: { user_id: g.userId } })).toHaveLength(1);
  });
});

describe("AI-asszisztens (valódi API-hívás nélkül)", () => {
  const prev = process.env.ANTHROPIC_API_KEY;
  it("kulcs nélkül szabályalapú mód, a modellt nem hívja", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    let called = false;
    const res = await askAssistant(ctx, { question: "Miben különbözik Szlovákia és Szlovénia?" }, async () => { called = true; return { text: "x", refused: false }; });
    expect(called).toBe(false); expect(res.mode).toBe("rules"); expect(res.facts.length).toBeGreaterThan(0); expect(res.plan.length).toBeGreaterThan(0);
  });
  it("kulccsal és bekapcsolva: csak ellenőrzött tényeket küld, a választ külön adja vissza; tény nélkül nem hív", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key-not-real";
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    await setSetting(await ctxFor(store, "admin"), { key: "ai_assistant_enabled", value: true });
    let sent = "";
    const caller: ModelCaller = async ({ user }) => { sent = user; return { text: "Válasz [1].", refused: false }; };
    const res = await askAssistant(ctx, { question: "Melyik ország rendszámjele a CH?" }, caller);
    expect(res.mode).toBe("ai"); expect(res.answer).toBe("Válasz [1]."); expect(sent).toContain("ELLENŐRZÖTT TÉNYEK");
    sent = "";
    const none = await askAssistant(ctx, { question: "qwxz zzzy kkkq" }, caller);
    expect(sent).toBe(""); expect(none.answer).toBeNull();
    const refused = await askAssistant(ctx, { question: "Melyik ország rendszámjele a CH?" }, async () => ({ text: "", refused: true }));
    expect(refused.answer).toBeNull(); expect(refused.facts.length).toBeGreaterThan(0);
    if (prev === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = prev;
  });
});
