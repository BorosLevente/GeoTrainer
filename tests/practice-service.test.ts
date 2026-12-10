import { describe, expect, it } from "vitest";
import { createRound, finishRound, getRound, submitAnswer, useHint } from "@/lib/server/services/practice";
import { countryId } from "@/lib/seed/build";
import { ctxFor, freshStore } from "./helpers/ctx";

const opts = { mapsAvailable: false };

describe("gyakorlási kör – szerveroldali motor", () => {
  it("létrehoz egy kört, és a kliens nézet NEM tartalmazza a helyes választ", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const r = await createRound(ctx, { mode: "clue", count: 8 }, opts);
    expect(r.count).toBe(8);
    const view = await getRound(ctx, r.sessionId);
    expect(view.items).toHaveLength(8);
    const json = JSON.stringify(view);
    expect(json).not.toMatch(/is_correct|correct_text|accepted_answers/);
    for (const it of view.items) expect(it.feedback).toBeNull();
    // ország-kérdésnél 4 lehetőség, mindegyik különböző
    for (const it of view.items.filter((i) => i.type === "country")) {
      expect(it.choices).toHaveLength(4);
      expect(new Set(it.choices.map((c) => c.id)).size).toBe(4);
    }
  });

  it("egy körön belül nem ismétlődik kérdés, és (ha a készlet engedi) ország sem", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const r = await createRound(ctx, { mode: "clue", count: 15 }, opts);
    const view = await getRound(ctx, r.sessionId);
    const qids = view.items.map((i) => i.questionId);
    expect(new Set(qids).size).toBe(qids.length);
    const qc = await store.list("question_countries", { where: { question_id: { in: qids } } });
    const primary = qids.map((id) => qc.find((x) => x.question_id === id)?.country_id);
    expect(new Set(primary).size).toBe(primary.length);
  });

  it("a válasz szerveroldalon ellenőrzött, idempotens, és a statisztika csak egyszer számolja", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const r = await createRound(ctx, { mode: "clue", count: 5, countryIds: [countryId("HU"), countryId("AT")] }, opts);
    const view = await getRound(ctx, r.sessionId);
    const item = view.items.find((i) => i.type === "country")!;
    const hu = countryId("HU");
    const first = await submitAnswer(ctx, r.sessionId, { index: item.index, answer: { kind: "country", countryId: hu }, timeMs: 3000 });
    expect(first.feedback.correct).toBe(true);
    expect(first.alreadyAnswered).toBe(false);
    const again = await submitAnswer(ctx, r.sessionId, { index: item.index, answer: { kind: "country", countryId: item.choices.find((c) => c.id !== hu)!.id }, timeMs: 1000 });
    expect(again.alreadyAnswered).toBe(true);
    expect(again.feedback.correct).toBe(true); // az első (tárolt) válasz marad érvényes
    expect(await store.count("attempts", { session_id: r.sessionId })).toBe(1);
    const prog = await store.first("user_question_progress", { user_id: ctx.viewer!.id, question_id: item.questionId });
    expect(prog?.box).toBe(1);
  });

  it("a felkínált lehetőségeken kívüli ország nem fogadható el (manipulált kérés)", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const r = await createRound(ctx, { mode: "clue", count: 10 }, opts);
    const view = await getRound(ctx, r.sessionId);
    const item = view.items.find((i) => i.type === "country" && i.presentation === "options")!;
    const all = await store.list("countries");
    const outsider = all.find((c) => !item.choices.some((x) => x.id === c.id))!;
    await expect(submitAnswer(ctx, r.sessionId, { index: item.index, answer: { kind: "country", countryId: outsider.id }, timeMs: 1000 })).rejects.toThrow(/Érvénytelen/);
  });

  it("más felhasználó köre nem olvasható és nem válaszolható meg", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student"); const other = await ctxFor(store, "teacher");
    const r = await createRound(ctx, { mode: "clue", count: 3 }, opts);
    await expect(getRound(other, r.sessionId)).rejects.toThrow(/nem található/);
    await expect(submitAnswer(other, r.sessionId, { index: 0, answer: { kind: "timeout" }, timeMs: 0 })).rejects.toThrow(/nem található/);
  });

  it("lezárt körbe nem menthető új válasz", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const r = await createRound(ctx, { mode: "clue", count: 3 }, opts);
    await finishRound(ctx, r.sessionId);
    await expect(submitAnswer(ctx, r.sessionId, { index: 0, answer: { kind: "timeout" }, timeMs: 0 })).rejects.toThrow(/lezárult/);
  });

  it("villámkérdés: az időkorlát túllépése szerveroldalon is hibás válasz", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const r = await createRound(ctx, { mode: "lightning", count: 12, countryIds: [countryId("HU"), countryId("AT")] }, opts);
    const view = await getRound(ctx, r.sessionId);
    expect(view.timeLimitS).toBe(10);
    const item = view.items.find((i) => i.type === "country")!;
    const res = await submitAnswer(ctx, r.sessionId, { index: item.index, answer: { kind: "country", countryId: countryId("HU") }, timeMs: 30_000 });
    expect(res.feedback.correct).toBe(false);
    expect(res.feedback.timedOut).toBe(true);
  });

  it("összehasonlító mód: a lehetőségek csak a kiválasztott országok", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const sel = [countryId("CZ"), countryId("SK")];
    const r = await createRound(ctx, { mode: "compare", count: 6, countryIds: sel }, opts);
    const view = await getRound(ctx, r.sessionId);
    for (const it of view.items.filter((i) => i.type === "country")) for (const c of it.choices) expect(sel).toContain(c.id);
    await expect(createRound(ctx, { mode: "compare", count: 6, countryIds: [sel[0]] }, opts)).rejects.toThrow(/legalább két/);
  });

  it("szabad válasz: a beírt országnév (ékezet nélkül, elírással) elfogadott, más ország neve nem", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const r = await createRound(ctx, { mode: "free_text", count: 8, countryIds: [countryId("HU"), countryId("AT")] }, opts);
    const view = await getRound(ctx, r.sessionId);
    const qc = await store.list("question_countries");
    const countryOf = (qid: string) => qc.find((x) => x.question_id === qid)?.country_id;
    const items = view.items.filter((i) => i.type === "country");
    expect(items.length).toBeGreaterThan(1);
    const [a, b] = items;
    const nameOf = (id?: string) => (id === countryId("HU") ? "magyarorszag" : "Ausztria");
    const wrongOf = (id?: string) => (id === countryId("HU") ? "Ausztria" : "magyarorszag");
    expect((await submitAnswer(ctx, r.sessionId, { index: a.index, answer: { kind: "text", text: nameOf(countryOf(a.questionId)) }, timeMs: 2000 })).feedback.correct).toBe(true);
    expect((await submitAnswer(ctx, r.sessionId, { index: b.index, answer: { kind: "text", text: wrongOf(countryOf(b.questionId)) }, timeMs: 2000 })).feedback.correct).toBe(false);
  });

  it("régió mód: a régiós kérdések lehetőségei ugyanazon ország régiói", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const r = await createRound(ctx, { mode: "region", count: 5 }, opts);
    const view = await getRound(ctx, r.sessionId);
    const regions = await store.list("regions");
    for (const it of view.items) {
      const cs = new Set(it.choices.map((c) => regions.find((x) => x.id === c.id)!.country_id));
      expect(cs.size).toBe(1);
    }
  });

  it("képes mód API-kulcs nélkül: csak illusztrált (nem Street View) kérdések", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const { sessionId } = await createRound(ctx, { mode: "image", count: 5 }, opts);
    const view = await getRound(ctx, sessionId);
    expect(view.items.length).toBe(5);
    for (const it of view.items) { expect(it.imageUrl).toMatch(/^\/meta\/.+\.svg$/); expect(it.streetview).toBeNull(); }
  });

  it("vázlat/függő kérdés soha nem kerül a gyakorlásba", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const drafts = new Set((await store.list("questions", { where: { status: { neq: "approved" } } })).map((q) => q.id));
    expect(drafts.size).toBeGreaterThan(0);
    for (let i = 0; i < 5; i++) {
      const r = await createRound({ ...ctx, now: new Date(ctx.now.getTime() + i * 1000) }, { mode: "map", count: 20 }, { mapsAvailable: true });
      const view = await getRound(ctx, r.sessionId);
      for (const it of view.items) expect(drafts.has(it.questionId)).toBe(false);
    }
  });

  it("hibás válasz után az ismétlő mód visszahozza a kérdést", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    await expect(createRound(ctx, { mode: "mistakes", count: 5 }, opts)).rejects.toThrow(/ismételnivaló/);
    const r = await createRound(ctx, { mode: "clue", count: 3 }, opts);
    const view = await getRound(ctx, r.sessionId);
    await submitAnswer(ctx, r.sessionId, { index: 0, answer: { kind: "timeout" }, timeMs: 10_000 });
    const later = { ...ctx, now: new Date(ctx.now.getTime() + 60 * 60_000) };
    const rr = await createRound(later, { mode: "mistakes", count: 5 }, opts);
    const v2 = await getRound(later, rr.sessionId);
    expect(v2.items.map((i) => i.questionId)).toContain(view.items[0].questionId);
    expect(v2.items[0].dueReview).toBe(true);
  });

  it("50/50 segítség: csak bekapcsolt segítségnél, és a helyes lehetőség megmarad", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const r0 = await createRound(ctx, { mode: "clue", count: 3 }, opts);
    await expect(useHint(ctx, r0.sessionId, 0)).rejects.toThrow(/segítség ki van kapcsolva/);
    const r = await createRound(ctx, { mode: "clue", count: 5, hints: true, countryIds: [countryId("PL"), countryId("CZ")] }, opts);
    const view = await getRound(ctx, r.sessionId);
    const item = view.items.find((i) => i.type === "country")!;
    const { removed } = await useHint(ctx, r.sessionId, item.index);
    expect(removed).toHaveLength(2);
    expect(removed).not.toContain(countryId("PL"));
  });
});

describe("egyországos kör", () => {
  it("nem ad „melyik ország?” kérdést, ha csak egy ország van kiválasztva", async () => {
    const store = freshStore(); const ctx = await ctxFor(store, "student");
    const r = await createRound(ctx, { mode: "clue", count: 15, countryIds: [countryId("HU")] }, opts);
    const view = await getRound(ctx, r.sessionId);
    expect(view.items.length).toBeGreaterThanOrEqual(10);
    for (const it of view.items) expect(it.type).not.toBe("country");
  });
});
