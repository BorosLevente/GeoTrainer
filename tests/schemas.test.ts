import { describe, it, expect } from "vitest";
import { countrySchema, categorySchema, clueSchema, clueImageSchema } from "@/lib/schemas";
import { parseField, searchFilter } from "@/components/AdminCrud";

const U = "11111111-1111-4111-8111-111111111111";
describe("admin sémák", () => {
  it("ország: üres (null) forrás URL és licenc elfogadott – az admin űrlap ezt küldi", () => {
    expect(countrySchema.safeParse({ iso2: "HU", name_hu: "Magyarország", name_en: "Hungary", continent: "Európa", source_url: null, license: null }).success).toBe(true);
  });
  it("ország: hibás ISO-kód, kontinens és URL elutasítva magyar üzenettel", () => {
    const r = countrySchema.safeParse({ iso2: "HUN", name_hu: "x", name_en: "y", continent: "Atlantisz", source_url: "nem-url" });
    expect(r.success).toBe(false); if (!r.success) expect(r.error.issues.map((i) => i.message).join()).toMatch(/2 betű.*kontinenst.*URL/s);
  });
  it("kategória slug", () => {
    expect(categorySchema.safeParse({ slug: "Bad Slug", name_hu: "x" }).success).toBe(false);
    expect(categorySchema.safeParse({ slug: "ok-slug", name_hu: "x", description: null }).success).toBe(true);
  });
  it("tananyag: országot és kategóriát (UUID) kér, nehézség 1–3", () => {
    const ok = { title: "t", country_id: U, category_id: U, difficulty: 2 };
    expect(clueSchema.safeParse(ok).success).toBe(true);
    expect(clueSchema.safeParse({ ...ok, country_id: null }).success).toBe(false);
    expect(clueSchema.safeParse({ ...ok, difficulty: 4 }).success).toBe(false);
    expect(clueSchema.safeParse({ ...ok, difficulty: 0 }).success).toBe(false);
  });
  it("tananyagkép: alt szöveg kötelező", () => {
    expect(clueImageSchema.safeParse({ clue_id: U, url: "https://x.hu/a.png", alt_text: "" }).success).toBe(false);
    expect(clueImageSchema.safeParse({ clue_id: U, url: "https://x.hu/a.png", alt_text: "bólya" }).success).toBe(true);
  });
});
describe("admin űrlap-segédek", () => {
  it("mezőértékek feldolgozása", () => {
    expect(parseField({ name: "iso2", label: "", upper: true, required: true }, " hu ")).toBe("HU");
    expect(parseField({ name: "n", label: "", kind: "number" }, "3")).toBe(3);
    expect(parseField({ name: "x", label: "" }, "")).toBeNull();
    expect(parseField({ name: "c", label: "", kind: "select" }, "")).toBeNull();
    expect(parseField({ name: "b", label: "", kind: "bool" }, undefined)).toBe(false);
  });
  it("a keresőszűrő nem enged vezérlőkaraktert a PostgREST-szűrőbe", () => {
    expect(searchFilter(["name_hu", "iso2"], "a,b)(%*")).toBe("name_hu.ilike.%a b%,iso2.ilike.%a b%");
    expect(searchFilter(["x"], " ,, ")).toBe("");
  });
});
