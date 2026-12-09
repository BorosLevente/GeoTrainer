import { describe, it, expect } from "vitest";
import { validateQuestion, emptyQuestion, toRpcPayload, cleanAccepted, questionFromRow, validateImageFile, type QuestionInput } from "@/lib/questions";
import { checkAnswer } from "@/lib/practice/session";
import { isTextCorrect } from "@/lib/practice/normalize";
import type { Question } from "@/types";

const C1 = "11111111-1111-4111-8111-111111111111", C2 = "22222222-2222-4222-8222-222222222222", CAT = "33333333-3333-4333-8333-333333333333";
const mk = (o: Partial<QuestionInput>): QuestionInput => ({ ...emptyQuestion(), prompt: "Melyik oldalon vezetnek?", country_ids: [C1], category_id: CAT, ...o });
const opts = (labels: string[], correct: number) => labels.map((label, i) => ({ label, is_correct: i === correct }));

describe("kérdés létrehozása és validációja", () => {
  it("érvényes feleletválasztós kérdés", () => {
    const r = validateQuestion(mk({ type: "multiple_choice", options: opts(["Bal", "Jobb"], 1) }));
    expect(r.ok).toBe(true);
  });
  it("pontosan egy helyes opció kell (0 és 2 is hiba)", () => {
    expect(validateQuestion(mk({ options: [{ label: "A", is_correct: false }, { label: "B", is_correct: false }] }))).toMatchObject({ ok: false });
    const two = validateQuestion(mk({ options: [{ label: "A", is_correct: true }, { label: "B", is_correct: true }] }));
    expect(two.ok).toBe(false); if (!two.ok) expect(two.errors.join()).toMatch(/Pontosan egy/);
  });
  it("legalább két, nem üres, nem ismétlődő opció", () => {
    expect(validateQuestion(mk({ options: opts(["A"], 0) })).ok).toBe(false);
    expect(validateQuestion(mk({ options: opts(["A", " "], 0) })).ok).toBe(false);
    expect(validateQuestion(mk({ options: opts(["Svédország", "svédország"], 0) })).ok).toBe(false);
  });
  it("legalább egy ország kötelező; érvénytelen UUID elutasítva", () => {
    expect(validateQuestion(mk({ country_ids: [], options: opts(["A", "B"], 0) })).ok).toBe(false);
    expect(validateQuestion(mk({ country_ids: ["nem-uuid"], options: opts(["A", "B"], 0) })).ok).toBe(false);
  });
  it("több országhoz kapcsolódó kérdés érvényes, a duplikált ország kiszűrődik", () => {
    const r = validateQuestion(mk({ country_ids: [C1, C2, C1], options: opts(["A", "B"], 0) }));
    expect(r.ok).toBe(true); if (r.ok) expect(r.value.country_ids).toEqual([C1, C2]);
  });
  it("igaz-hamis: csak igaz/hamis lehet a helyes válasz, normalizálva", () => {
    expect(validateQuestion(mk({ type: "true_false", correct_text: "" })).ok).toBe(false);
    expect(validateQuestion(mk({ type: "true_false", correct_text: "talán" })).ok).toBe(false);
    const r = validateQuestion(mk({ type: "true_false", correct_text: " IGAZ ", options: [] }));
    expect(r.ok && r.value.correct_text).toBe("igaz");
  });
  it("szöveges: helyes válasz kötelező; elfogadott válaszok tisztítva (üres, duplikált, fő válasz ismétlése)", () => {
    expect(validateQuestion(mk({ type: "text", correct_text: "" })).ok).toBe(false);
    expect(cleanAccepted(["Svédo.", " ", "svedo.", "Svédország", "Sweden"], "Svédország")).toEqual(["Svédo.", "Sweden"]);
  });
  it("képes kérdés: kép és alt szöveg kötelező, előnézethez érvényes URL", () => {
    expect(validateQuestion(mk({ type: "image", options: opts(["A", "B"], 0) })).ok).toBe(false);
    expect(validateQuestion(mk({ type: "image", image_url: "ftp://x", image_alt: "x", options: opts(["A", "B"], 0) })).ok).toBe(false);
    expect(validateQuestion(mk({ type: "image", image_url: "https://x.hu/a.jpg", options: opts(["A", "B"], 0) })).ok).toBe(false); // alt hiányzik
    expect(validateQuestion(mk({ type: "image", image_url: "https://x.hu/a.jpg", image_alt: "bólya", options: opts(["A", "B"], 0) })).ok).toBe(true);
  });
  it("képes kérdés opciók nélkül szöveges választ igényel", () => {
    const base = { type: "image" as const, image_url: "https://x.hu/a.jpg", image_alt: "k", options: [] };
    expect(validateQuestion(mk({ ...base, correct_text: "" })).ok).toBe(false);
    expect(validateQuestion(mk({ ...base, correct_text: "Japán" })).ok).toBe(true);
  });
  it("a típushoz nem tartozó mezők nem kerülnek az RPC-be", () => {
    const tf = toRpcPayload(mk({ type: "true_false", correct_text: "hamis", options: opts(["A", "B"], 0), accepted_answers: ["x"] }));
    expect(tf.options).toEqual([]); expect(tf.accepted_answers).toEqual([]);
    const mc = toRpcPayload(mk({ type: "multiple_choice", correct_text: "valami", options: opts(["A", "B"], 1) }));
    expect(mc.correct_text).toBe(""); expect(mc.options).toHaveLength(2);
  });
  it("szerkesztéskor az adatbázis-sor visszaalakítható űrlapállapotra", () => {
    const f = questionFromRow({ id: "q", type: "multiple_choice", prompt: "p", category_id: null, difficulty: 2, correct_text: null, accepted_answers: null,
      question_countries: [{ country_id: C1 }], question_options: [{ label: "B", is_correct: true, position: 1 }, { label: "A", is_correct: false, position: 0 }] });
    expect(f.options.map((o) => o.label)).toEqual(["A", "B"]); expect(f.country_ids).toEqual([C1]); expect(f.accepted_answers).toEqual([]);
  });
});

describe("képfeltöltés előellenőrzése", () => {
  it("típus- és méretkorlát", () => {
    expect(validateImageFile({ type: "image/png", size: 1000 })).toBeNull();
    expect(validateImageFile({ type: "image/svg+xml", size: 1000 })).toMatch(/Csak JPEG/);
    expect(validateImageFile({ type: "application/pdf", size: 1000 })).not.toBeNull();
    expect(validateImageFile({ type: "image/jpeg", size: 2 * 1024 * 1024 + 1 })).toMatch(/2 MB/);
    expect(validateImageFile({ type: "image/jpeg", size: 0 })).not.toBeNull();
  });
});

const Q = (o: Partial<Question>): Question => ({ id: "q", category_id: null, type: "multiple_choice", prompt: "?", image_url: null, correct_text: null, accepted_answers: [], explanation: "", difficulty: 1, countryIds: ["a"], options: [], ...o });
describe("válaszellenőrzés", () => {
  it("feleletválasztós: csak a helyes opció azonosítója fogadható el", () => {
    const q = Q({ options: [{ id: "o1", label: "A", is_correct: false, position: 0 }, { id: "o2", label: "B", is_correct: true, position: 1 }] });
    expect(checkAnswer(q, "o2")).toBe(true); expect(checkAnswer(q, "o1")).toBe(false);
    expect(checkAnswer(q, "B")).toBe(false); // a címke nem azonosító – nem lehet vele kijátszani
    expect(checkAnswer(q, "")).toBe(false);
  });
  it("igaz-hamis mindkét irányban", () => {
    const t = Q({ type: "true_false", correct_text: "igaz" }), f = Q({ type: "true_false", correct_text: "hamis" });
    expect(checkAnswer(t, "Igaz")).toBe(true); expect(checkAnswer(t, "Hamis")).toBe(false);
    expect(checkAnswer(f, "hamis")).toBe(true); expect(checkAnswer(f, "igaz")).toBe(false);
  });
  it("szöveges: normalizált egyezés a fő és az elfogadott válaszokra", () => {
    const q = Q({ type: "text", correct_text: "Svédország", accepted_answers: ["Sweden"] });
    expect(checkAnswer(q, "  SVEDORSZAG ")).toBe(true); // ékezet- és kisbetű-független
    expect(checkAnswer(q, "svedorsag")).toBe(false); // elgépelés → hibás
    expect(checkAnswer(q, " svédország! ")).toBe(true); expect(checkAnswer(q, "sweden")).toBe(true);
    expect(isTextCorrect("   ", [""])).toBe(false);
  });
});
