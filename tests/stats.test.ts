import { describe, it, expect } from "vitest";
import { accuracy, avgTimeMs, confusedPairs, countryKey, countryStats, groupStats, progressByDay, sessionCount, weakest } from "@/lib/practice/stats";
import type { Attempt } from "@/types";

const A = (o: Partial<Attempt>): Attempt => ({ question_id: "q", expected_country_id: null, chosen_country_id: null, category_id: "c", is_correct: true, time_ms: 1000, created_at: "2026-01-01T10:00:00Z", session_id: "s1", question_country_ids: ["hu"], ...o });

describe("statisztika – több országos kérdések", () => {
  it("a többországos kérdés NEM kerül az első országhoz", () => {
    const xs = [A({ question_country_ids: ["hu", "jp"], expected_country_id: "hu", is_correct: false }), A({ question_country_ids: ["hu"] })];
    const { byCountry, multi } = countryStats(xs);
    expect(byCountry).toEqual([{ key: "hu", total: 1, correct: 1, accuracy: 1 }]);
    expect(multi).toEqual({ total: 1, correct: 0, accuracy: 0 });
  });
  it("a régi (hibásan az első országhoz mentett) sor is helyesen sorolódik a jelenlegi kapcsolatok alapján", () => {
    expect(countryKey(A({ question_country_ids: ["hu", "jp"], expected_country_id: "hu" }))).toBeNull();
  });
  it("kapcsolat nélküli (ország nélküli) kérdés egyik országhoz sem tartozik", () => {
    expect(countryStats([A({ question_country_ids: [] })]).byCountry).toEqual([]);
  });
  it("kapcsolati adat hiányában a mentett expected_country_id-ra esik vissza", () => {
    expect(countryKey({ ...A({ expected_country_id: "fr" }), question_country_ids: undefined })).toBe("fr");
  });
  it("az összekevert párok csak egyértelmű várt országnál számítanak", () => {
    const xs = [A({ is_correct: false, chosen_country_id: "jp" }), A({ is_correct: false, chosen_country_id: "jp" }),
      A({ is_correct: false, chosen_country_id: "fr", question_country_ids: ["hu", "de"] })];
    expect(confusedPairs(xs)).toEqual([{ expected: "hu", chosen: "jp", count: 2 }]);
  });
});

describe("statisztika – számítások és üres állapot", () => {
  it("üres adatbázis: minden mutató 0/üres, nem NaN", () => {
    expect(accuracy([])).toBe(0); expect(avgTimeMs([])).toBe(0);
    expect(countryStats([])).toEqual({ byCountry: [], multi: { total: 0, correct: 0, accuracy: 0 } });
    expect(groupStats([], () => "x")).toEqual([]); expect(weakest([])).toEqual([]);
    expect(confusedPairs([])).toEqual([]); expect(progressByDay([])).toEqual([]); expect(sessionCount([])).toBe(0);
  });
  it("gyakorlási alkalom = különböző munkamenet, amelyben van mentett válasz", () => {
    expect(sessionCount([A({ session_id: "s1" }), A({ session_id: "s1" }), A({ session_id: "s2" })])).toBe(2);
  });
  it("leggyengébb: minimum próbálkozás alatt nem jelenik meg, a 100%-os sem", () => {
    const xs = [A({ is_correct: false }), A({ is_correct: false }), A({ question_country_ids: ["jp"] }), A({ question_country_ids: ["jp"] }), A({ question_country_ids: ["jp"] })];
    expect(weakest(countryStats(xs).byCountry, 5, 3).map((g) => g.key)).toEqual([]); // hu: 2 db < 3; jp: 100%
    expect(weakest(countryStats(xs).byCountry, 5, 2).map((g) => g.key)).toEqual(["hu"]);
  });
  it("válaszidő és pontosság átlaga", () => {
    const xs = [A({ time_ms: 1000 }), A({ time_ms: 3000, is_correct: false })];
    expect(avgTimeMs(xs)).toBe(2000); expect(accuracy(xs)).toBe(0.5);
  });
});
