import { describe, it, expect } from "vitest";
import { normalizeText, isTextCorrect } from "@/lib/practice/normalize";
import { canAccessAdmin, canReadUserData } from "@/lib/permissions";
import { loginSchema, registerSchema } from "@/lib/schemas";

describe("szöveges válaszok", () => {
  it("normalizál kis/nagybetűt, szóközt, ékezetet", () => {
    expect(normalizeText("  Svéd   ORSZÁG! ")).toBe("sved orszag");
    expect(isTextCorrect(" svédország ", ["Svédország"])).toBe(true);
    expect(isTextCorrect("norvégia", ["Svédország"])).toBe(false);
    expect(isTextCorrect("", [""])).toBe(false);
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
