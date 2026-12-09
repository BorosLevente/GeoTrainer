import { describe, expect, it } from "vitest";
import { selectQuestions, type CandidateMeta, type SelectionInput } from "@/lib/engine/selection";
import { nextProgress, emptyProgress, isDue, RETRY_MINUTES, MAX_BOX } from "@/lib/engine/srs";
import { gradeAnswer, textMatches, type GradeContext, type GradeQuestion } from "@/lib/engine/grading";
import { pickChoices } from "@/lib/engine/distractors";
import { mulberry32 } from "@/lib/engine/random";
import { calibration, comparePeriods, confusions, fullAnalytics, masteryLevel, masteryScore, overview, type AttemptFact } from "@/lib/engine/analytics";
import { DAILY_XP_CAP, dailyChallengeIds, earnedBadges, levelFromXp, streak, totalXp } from "@/lib/engine/gamification";
import { canTransition, findDuplicates, questionDraftSchema } from "@/lib/engine/moderation";
import { classSummary, csvField, generateInviteCode, INVITE_ALPHABET, normalizeInviteCode, toCsv } from "@/lib/engine/education";

const NOW = new Date("2026-06-01T10:00:00Z");
const cand = (id: string, country: string, cat = "c1", diff = 1, loc: string | null = null): CandidateMeta => ({ id, countryIds: [country], regionId: null, categoryId: cat, difficulty: diff, locationKey: loc });
const input = (over: Partial<SelectionInput>): SelectionInput => ({
  candidates: [], count: 10, progress: new Map(), recentQuestionIds: [], lastRoundCountryIds: [], countryAccuracy: new Map(),
  confusionCountryIds: new Set(), targetDifficulty: null, now: NOW, seed: 42, ...over
});
const fact = (o: Partial<AttemptFact>): AttemptFact => ({
  question_id: "q1", session_id: "s1", is_correct: true, time_ms: 4000, created_at: "2026-05-30T10:00:00Z", confidence: null,
  country_id: "HU", multi_country: false, region_id: null, category_id: "c1", difficulty: 1, chosen_country_id: null, mode: "clue", timed_out: false, ...o
});

describe("kérdésválasztó motor", () => {
  const pool = Array.from({ length: 40 }, (_, i) => cand(`q${i}`, `C${i % 20}`, `cat${i % 4}`));
  it("determinisztikus: azonos seed → azonos kör", () => {
    const a = selectQuestions(input({ candidates: pool })).picks.map((p) => p.meta.id);
    const b = selectQuestions(input({ candidates: pool })).picks.map((p) => p.meta.id);
    expect(a).toEqual(b);
    expect(selectQuestions(input({ candidates: pool, seed: 7 })).picks.map((p) => p.meta.id)).not.toEqual(a);
  });
  it("nincs ismétlődő kérdés, és amíg van új ország, nem ismétel országot", () => {
    const r = selectQuestions(input({ candidates: pool, count: 15 }));
    const ids = r.picks.map((p) => p.meta.id);
    expect(new Set(ids).size).toBe(15);
    expect(new Set(r.picks.map((p) => p.meta.countryIds[0])).size).toBe(15);
  });
  it("minden választásnak van naplózott indoka", () => {
    for (const p of selectQuestions(input({ candidates: pool })).picks) expect(p.reasons.length).toBeGreaterThan(0);
  });
  it("az esedékes ismétlés bekerül, de legfeljebb a kör 40%-a", () => {
    const progress = new Map(pool.map((c) => [c.id, { ...emptyProgress(), seen_count: 1, wrong_count: 1, due_at: "2026-05-31T00:00:00Z" }]));
    const r = selectQuestions(input({ candidates: pool, progress, count: 10 }));
    expect(r.picks.filter((p) => p.due)).toHaveLength(4);
  });
  it("kis készletnél nem gyárt hamis változatosságot: jelzi a korlátot", () => {
    const r = selectQuestions(input({ candidates: pool.slice(0, 3), count: 10 }));
    expect(r.picks).toHaveLength(3);
    expect(r.limited?.available).toBe(3);
  });
  it("az ismétlő mód csak korábban hibás / esedékes kérdést ad", () => {
    const progress = new Map([["q1", { ...emptyProgress(), seen_count: 2, wrong_count: 1 }], ["q2", { ...emptyProgress(), seen_count: 2, correct_count: 2 }]]);
    const r = selectQuestions(input({ candidates: pool, progress, review: true }));
    expect(r.picks.map((p) => p.meta.id)).toEqual(["q1"]);
  });
  it("egymás után lehetőleg nincs azonos kategória", () => {
    const r = selectQuestions(input({ candidates: pool, count: 12 }));
    let same = 0; for (let i = 1; i < r.picks.length; i++) if (r.picks[i].meta.categoryId === r.picks[i - 1].meta.categoryId) same++;
    expect(same).toBe(0);
  });
});

describe("spaced repetition", () => {
  it("hibás válasz: doboz 0, 10 perc múlva esedékes", () => {
    const p = nextProgress(null, { correct: false, confidence: null }, NOW);
    expect(p.box).toBe(0); expect(p.wrong_count).toBe(1);
    expect(new Date(p.due_at!).getTime() - NOW.getTime()).toBe(RETRY_MINUTES * 60_000);
  });
  it("helyes válasz: doboz nő, a tippelt (bizonytalan) helyes nem lépteti", () => {
    let p = nextProgress(null, { correct: true, confidence: 3 }, NOW);
    expect(p.box).toBe(1);
    p = nextProgress(p, { correct: true, confidence: 1 }, NOW);
    expect(p.box).toBe(1); expect(p.lucky_count).toBe(1);
    for (let i = 0; i < 20; i++) p = nextProgress(p, { correct: true, confidence: 3 }, NOW);
    expect(p.box).toBe(MAX_BOX);
  });
  it("időtúllépés hibának számít", () => {
    expect(nextProgress(null, { correct: true, confidence: null, timedOut: true }, NOW).last_result).toBe(false);
  });
  it("isDue", () => {
    expect(isDue({ due_at: "2026-06-01T09:00:00Z" }, NOW)).toBe(true);
    expect(isDue({ due_at: "2026-06-02T09:00:00Z" }, NOW)).toBe(false);
    expect(isDue(null, NOW)).toBe(false);
  });
});

describe("szerveroldali értékelés", () => {
  const ctx: GradeContext = { countries: [{ id: "HU", names: ["Magyarország", "Hungary"], display: "Magyarország" }, { id: "SK", names: ["Szlovákia", "Slovakia"], display: "Szlovákia" }], regions: [] };
  const q = (o: Partial<GradeQuestion>): GradeQuestion => ({ id: "q", type: "country", correct_text: null, accepted_answers: [], countryIds: ["HU"], region_id: null, options: [], ...o });
  it("ország-kérdés: csak a felkínált lehetőség érvényes", () => {
    expect(gradeAnswer(q({}), { presentation: "options", choice_ids: ["HU", "SK"] }, { kind: "country", countryId: "HU" }, ctx).correct).toBe(true);
    expect(gradeAnswer(q({}), { presentation: "options", choice_ids: ["SK"] }, { kind: "country", countryId: "HU" }, ctx).valid).toBe(false);
  });
  it("szabad szöveg: ékezet- és kisbetű-tűrő, egy betű elírást enged hosszú névnél", () => {
    expect(gradeAnswer(q({}), { presentation: "free_text" }, { kind: "text", text: "magyarorszag" }, ctx).correct).toBe(true);
    expect(gradeAnswer(q({}), { presentation: "free_text" }, { kind: "text", text: "Hungary" }, ctx).correct).toBe(true);
    expect(gradeAnswer(q({}), { presentation: "free_text" }, { kind: "text", text: "Szlovákia" }, ctx).correct).toBe(false);
    expect(textMatches("Budapesst", ["Budapest"])).toBe(true);
    expect(textMatches("Bécs", ["Pécs"])).toBe(false);
  });
  it("feleletválasztós: rossz opció magyarázata visszajön, ismeretlen opció érvénytelen", () => {
    const mc = q({ type: "multiple_choice", options: [{ id: "a", label: "Igen", is_correct: true, explanation: null }, { id: "b", label: "Nem", is_correct: false, explanation: "Mert." }] });
    expect(gradeAnswer(mc, { presentation: "options" }, { kind: "option", optionId: "b" }, ctx)).toMatchObject({ correct: false, optionExplanation: "Mert." });
    expect(gradeAnswer(mc, { presentation: "options" }, { kind: "option", optionId: "zzz" }, ctx).valid).toBe(false);
  });
  it("igaz-hamis és időtúllépés", () => {
    const tf = q({ type: "true_false", correct_text: "hamis" });
    expect(gradeAnswer(tf, { presentation: "true_false" }, { kind: "bool", value: false }, ctx).correct).toBe(true);
    expect(gradeAnswer(tf, { presentation: "true_false" }, { kind: "timeout" }, ctx)).toMatchObject({ correct: false, timedOut: true });
  });
});

describe("válaszlehetőségek", () => {
  const ents = Array.from({ length: 30 }, (_, i) => ({ id: `C${i}`, group: i < 10 ? "EU" : "AS" }));
  it("a helyes pontosan egyszer, 4 különböző, azonos kontinensről", () => {
    for (let s = 0; s < 50; s++) {
      const ch = pickChoices({ correctId: "C1", entities: ents, rng: mulberry32(s) });
      expect(ch).toHaveLength(4); expect(new Set(ch).size).toBe(4);
      expect(ch.filter((c) => c === "C1")).toHaveLength(1);
      expect(ch.every((c) => +c.slice(1) < 10)).toBe(true);
    }
  });
  it("a preferált (összekevert) ország bekerül", () => {
    expect(pickChoices({ correctId: "C1", entities: ents, preferred: ["C25"], rng: mulberry32(1) })).toContain("C25");
  });
});

describe("analitika (csak tárolt válaszokból)", () => {
  it("üres adatnál nincs kitalált szám", () => {
    expect(overview([])).toMatchObject({ total: 0, accuracy: 0 });
    expect(masteryScore([fact({}), fact({})])).toBeNull();
    expect(masteryLevel(null)).toBe("nincs adat");
  });
  it("összekeverés-párok és kalibráció", () => {
    const xs = [fact({ is_correct: false, chosen_country_id: "SK" }), fact({ is_correct: false, chosen_country_id: "SK" }), fact({ is_correct: true, confidence: 1 }), fact({ is_correct: false, confidence: 3 })];
    expect(confusions(xs)[0]).toMatchObject({ expected: "HU", chosen: "SK", count: 2 });
    const c = calibration(xs);
    expect(c.luckyGuesses).toBe(1); expect(c.overconfidentErrors).toBe(1);
  });
  it("időszak-összehasonlítás", () => {
    const xs = [fact({ created_at: "2026-05-30T10:00:00Z" }), fact({ created_at: "2026-05-20T10:00:00Z", is_correct: false })];
    const p = comparePeriods(xs, NOW, 7);
    expect(p.current.total).toBe(1); expect(p.previous.total).toBe(1); expect(p.accuracyDelta).toBeCloseTo(1);
  });
  it("teljesítmény: 50 000 válasz feldolgozása 2 s alatt", () => {
    const xs = Array.from({ length: 50_000 }, (_, i) => fact({ question_id: `q${i % 500}`, session_id: `s${i % 900}`, is_correct: i % 3 !== 0, country_id: `C${i % 60}`, chosen_country_id: i % 3 === 0 ? `C${(i + 1) % 60}` : null, created_at: new Date(NOW.getTime() - (i % 365) * 86_400_000).toISOString() }));
    const t = performance.now();
    const a = fullAnalytics(xs, NOW);
    expect(performance.now() - t).toBeLessThan(2000);
    expect(a.overview.total).toBe(50_000);
  });
});

describe("játékosítás", () => {
  it("XP napi plafonnal, ugyanaz a kérdés naponta egyszer ér XP-t", () => {
    const same = Array.from({ length: 5 }, () => fact({ difficulty: 3 }));
    expect(totalXp(same).total).toBe(30);
    const many = Array.from({ length: 200 }, (_, i) => fact({ question_id: `q${i}`, difficulty: 3 }));
    expect(totalXp(many).total).toBe(DAILY_XP_CAP);
  });
  it("szintek és sorozat", () => {
    expect(levelFromXp(0).level).toBe(1); expect(levelFromXp(100).level).toBe(2); expect(levelFromXp(299).level).toBe(2);
    const days = ["2026-05-29", "2026-05-30", "2026-05-31", "2026-06-01"].map((d) => ({ created_at: `${d}T08:00:00Z` }));
    expect(streak(days, NOW)).toEqual({ current: 4, best: 4 });
    expect(streak(days, new Date("2026-06-05T10:00:00Z")).current).toBe(0);
  });
  it("jelvények és napi kihívás", () => {
    expect(earnedBadges([fact({})], { now: NOW, masteredCountries: 0 })).toEqual(["first_answer"]);
    const ids = Array.from({ length: 30 }, (_, i) => `q${i}`);
    expect(dailyChallengeIds(ids, "2026-06-01")).toEqual(dailyChallengeIds([...ids].reverse(), "2026-06-01"));
    expect(dailyChallengeIds(ids, "2026-06-01")).not.toEqual(dailyChallengeIds(ids, "2026-06-02"));
  });
});

describe("moderáció", () => {
  const actor = (id: string, mod = false, admin = false) => ({ id, isModerator: mod, isAdmin: admin });
  it("saját beküldést moderátor sem hagyhat jóvá; nem moderátor semmit", () => {
    const q = { status: "pending_review" as const, submitted_by: "m1" };
    expect(canTransition("approve", q, actor("m1", true)).ok).toBe(false);
    expect(canTransition("approve", q, actor("m2", true)).ok).toBe(true);
    expect(canTransition("approve", q, actor("u1")).ok).toBe(false);
    expect(canTransition("approve", { ...q, status: "draft" }, actor("m2", true)).ok).toBe(false);
    expect(canTransition("restore", { status: "archived", submitted_by: null }, actor("m2", true)).ok).toBe(false);
  });
  it("vázlat séma: forrás kötelező, egy helyes opció, képhez licenc", () => {
    const base = { type: "multiple_choice", prompt: "Melyik a helyes válasz itt?", category_id: crypto.randomUUID(), difficulty: 1, certainty: "fact", country_ids: [crypto.randomUUID()], explanation: "Ez egy kellően hosszú magyarázat a teszthez.", sources: [{ url: "https://example.org" }], options: [{ label: "A", is_correct: true }, { label: "B", is_correct: false }] };
    expect(questionDraftSchema.safeParse(base).success).toBe(true);
    expect(questionDraftSchema.safeParse({ ...base, sources: [] }).success).toBe(false);
    expect(questionDraftSchema.safeParse({ ...base, options: [{ label: "A", is_correct: true }, { label: "B", is_correct: true }] }).success).toBe(false);
    expect(questionDraftSchema.safeParse({ ...base, image_url: "https://example.org/a.jpg" }).success).toBe(false);
  });
  it("duplikátumszűrés", () => {
    const hits = findDuplicates({ prompt: "Melyik ország rendszámjele a CH?", type: "country", answerKey: "X" }, [{ id: "1", prompt: "Melyik ország rendszámjele a CH ?", type: "country", answerKey: "X", status: "approved" }, { id: "2", prompt: "Hol beszélnek finnül?", type: "country", answerKey: "Y", status: "approved" }]);
    expect(hits.map((h) => h.id)).toEqual(["1"]); expect(hits[0].level).toBe("duplicate");
  });
});

describe("oktatás", () => {
  it("meghívókód: csak egyértelmű karakterek, normalizálás", () => {
    const c = generateInviteCode();
    expect(c).toHaveLength(8); expect([...c].every((x) => INVITE_ALPHABET.includes(x))).toBe(true);
    expect(normalizeInviteCode(" ab-cd 12 ")).toBe("ABCD12");
  });
  it("CSV: képletinjekció ellen véd, idézőjelez, BOM-mal kezd", () => {
    expect(csvField("=HYPERLINK(1)")).toBe(`"'=HYPERLINK(1)"`);
    expect(csvField('a"b')).toBe(`"a""b"`);
    expect(toCsv(["a"], [[1]]).charCodeAt(0)).toBe(0xfeff);
  });
  it("osztályösszesítő", () => {
    expect(classSummary([{ userId: "a", name: "A", finished: true, total: 10, correct: 5, avgTimeMs: 1, finishedAt: null }, { userId: "b", name: "B", finished: false, total: 0, correct: 0, avgTimeMs: 0, finishedAt: null }])).toMatchObject({ students: 2, completed: 1, completionRate: 0.5, avgAccuracy: 0.5 });
  });
});
