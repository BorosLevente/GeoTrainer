import { describe, it, expect } from "vitest";
import { normalizeText, isTextCorrect } from "@/lib/practice/normalize";
import { filterCountries, filterQuestions, buildQuiz } from "@/lib/practice/filters";
import { startSession, submitAnswer, nextQuestion, summarize, currentQuestion } from "@/lib/practice/session";
import { accuracy, groupStats, weakest, confusedPairs, avgTimeMs, progressByDay } from "@/lib/practice/stats";
import { canAccessAdmin, canReadUserData } from "@/lib/permissions";
import { loginSchema, registerSchema } from "@/lib/schemas";
import type { Attempt, Country, PracticeSettings, Question } from "@/types";

const q = (id: string, countryIds: string[], over: Partial<Question> = {}): Question => ({
  id, category_id: "c1", type: "text", prompt: "?", image_url: null, correct_text: "Svédország", accepted_answers: [],
  explanation: "", difficulty: 1, countryIds, options: [], ...over
});
const base: PracticeSettings = { mode: "single", countryIds: ["hu"], categoryIds: [], difficulty: null, count: 10, types: [] };
const att = (o: Partial<Attempt>): Attempt => ({ question_id: "q", expected_country_id: "hu", chosen_country_id: null, category_id: "c1", is_correct: true, time_ms: 1000, created_at: "2025-01-01T10:00:00Z", ...o });

describe("szöveges válaszok", () => {
  it("normalizál kis/nagybetűt, szóközt, ékezetet", () => {
    expect(normalizeText("  Svéd   ORSZÁG! ")).toBe("sved orszag");
    expect(isTextCorrect(" svédország ", ["Svédország"])).toBe(true);
    expect(isTextCorrect("norvégia", ["Svédország"])).toBe(false);
    expect(isTextCorrect("", [""])).toBe(false);
  });
});

describe("országok és kérdések szűrése", () => {
  const cs: Country[] = [
    { id: "1", iso2: "HU", name_hu: "Magyarország", name_en: "Hungary", continent: "Európa" },
    { id: "2", iso2: "JP", name_hu: "Japán", name_en: "Japan", continent: "Ázsia" }
  ];
  it("keres és kontinens szerint szűr", () => {
    expect(filterCountries(cs, "magyar", null)).toHaveLength(1);
    expect(filterCountries(cs, "japan", null)[0].iso2).toBe("JP");
    expect(filterCountries(cs, "", "Ázsia")).toHaveLength(1);
  });
  it("egy ország: csak a kiválasztotthoz tartozó kérdések", () => {
    const qs = [q("a", ["hu"]), q("b", ["jp"]), q("c", ["hu", "jp"]), q("d", [])];
    expect(filterQuestions(qs, base).map((x) => x.id)).toEqual(["a"]);
  });
  it("összehasonlítás: csak a kiválasztott országok", () => {
    const qs = [q("a", ["hu"]), q("b", ["jp"]), q("c", ["hu", "jp"]), q("d", ["fr"])];
    const s = { ...base, mode: "compare" as const, countryIds: ["hu", "jp"] };
    expect(filterQuestions(qs, s).map((x) => x.id).sort()).toEqual(["a", "b", "c"]);
  });
  it("véletlen mód, kategória, nehézség, típus", () => {
    const qs = [q("a", ["hu"], { difficulty: 2 }), q("b", ["jp"], { type: "true_false", category_id: "c2" })];
    const r: PracticeSettings = { ...base, mode: "random" };
    expect(filterQuestions(qs, r)).toHaveLength(2);
    expect(filterQuestions(qs, { ...r, categoryIds: ["c2"] }).map((x) => x.id)).toEqual(["b"]);
    expect(filterQuestions(qs, { ...r, difficulty: 2 }).map((x) => x.id)).toEqual(["a"]);
    expect(filterQuestions(qs, { ...r, types: ["true_false"] }).map((x) => x.id)).toEqual(["b"]);
    expect(buildQuiz(qs, { ...r, count: 1 })).toHaveLength(1);
  });
});

describe("gyakorlási munkamenet", () => {
  it("válaszol, nem enged duplikációt, összegez", () => {
    let s = startSession([q("a", ["hu"]), q("b", ["hu"], { type: "multiple_choice", options: [{ id: "o1", label: "x", is_correct: true, position: 0 }, { id: "o2", label: "y", is_correct: false, position: 1 }] })]);
    s = nextQuestion(s); expect(s.index).toBe(0); // válasz nélkül nem lép tovább
    s = submitAnswer(s, "svédország", 2000);
    s = submitAnswer(s, "rossz", 100); // duplikáció – figyelmen kívül marad
    expect(s.answers).toHaveLength(1);
    s = nextQuestion(s);
    expect(currentQuestion(s)?.id).toBe("b");
    s = submitAnswer(s, "o2", 4000); s = nextQuestion(s);
    expect(s.finished).toBe(true);
    expect(summarize(s)).toEqual({ total: 2, correct: 1, wrong: 1, accuracy: 0.5, avgTimeMs: 3000 });
  });
  it("igaz-hamis", () => {
    const s = submitAnswer(startSession([q("t", ["hu"], { type: "true_false", correct_text: "igaz" })]), "Igaz", 10);
    expect(s.answers[0].correct).toBe(true);
  });
});

describe("statisztika", () => {
  const xs = [att({}), att({ is_correct: false, chosen_country_id: "jp", time_ms: 3000 }), att({ is_correct: false, chosen_country_id: "jp" }), att({ expected_country_id: "jp", created_at: "2025-01-02T10:00:00Z" })];
  it("alapszámítások", () => {
    expect(accuracy(xs)).toBe(0.5);
    expect(avgTimeMs(xs)).toBe(1500);
    expect(accuracy([])).toBe(0);
  });
  it("leggyengébb és összekevert", () => {
    const g = groupStats(xs, (a) => a.expected_country_id);
    expect(weakest(g, 5, 3)[0].key).toBe("hu");
    expect(confusedPairs(xs)).toEqual([{ expected: "hu", chosen: "jp", count: 2 }]);
  });
  it("időbeli fejlődés", () => {
    expect(progressByDay(xs)).toEqual([{ day: "2025-01-01", accuracy: 33, total: 3 }, { day: "2025-01-02", accuracy: 100, total: 1 }]);
  });
});

describe("jogosultság és hitelesítés", () => {
  it("admin csak adminnak, adat csak a tulajdonosnak", () => {
    expect(canAccessAdmin("admin")).toBe(true);
    expect(canAccessAdmin("user")).toBe(false);
    expect(canAccessAdmin(undefined)).toBe(false);
    expect(canReadUserData("a", "a")).toBe(true);
    expect(canReadUserData("a", "b")).toBe(false);
    expect(canReadUserData(null, "b")).toBe(false);
  });
  it("űrlapsémák", () => {
    expect(loginSchema.safeParse({ email: "x", password: "y" }).success).toBe(false);
    expect(registerSchema.safeParse({ displayName: "Anna", email: "a@b.hu", password: "12345678" }).success).toBe(true);
    expect(registerSchema.safeParse({ displayName: "Anna", email: "a@b.hu", password: "123" }).success).toBe(false);
  });
});
