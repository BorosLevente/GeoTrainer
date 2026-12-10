import { describe, expect, it } from "vitest";
import { UNITS, buildPath } from "@/lib/campaign";
import { buildContentSeed } from "@/lib/seed/build";

const all = new Set(buildContentSeed().countries!.map((c) => c.iso2));

describe("kampány", () => {
  it("minden seed-ország pontosan egyszer szerepel az ösvényen", () => {
    const listed = UNITS.flatMap((u) => u.countries);
    expect(new Set(listed).size).toBe(listed.length);
    expect([...all].filter((c) => !listed.includes(c))).toEqual([]);
  });
  it("az első állomás az aktuális, a többi zárolt; teljesítés után lép tovább", () => {
    let p = buildPath([], all);
    expect(p[0].nodes[0].state).toBe("current");
    expect(p[0].nodes[1].state).toBe("locked");
    expect(p[1].unlocked).toBe(false);
    p = buildPath([{ countries: ["HU"], answered: 8, correct: 6 }], all);
    expect(p[0].nodes[0].state).toBe("done");
    expect(p[0].nodes[1].state).toBe("current");
  });
  it("az egységteszt csak az összes állomás után nyílik, sikeres teszt után a következő egység", () => {
    const step = UNITS[0].countries.map((c) => ({ countries: [c], answered: 5, correct: 5 }));
    let p = buildPath(step, all);
    expect(p[0].test.state).toBe("current");
    p = buildPath([...step, { countries: [...UNITS[0].countries].reverse(), answered: 15, correct: 12 }], all);
    expect(p[0].test.state).toBe("done");
    expect(p[1].unlocked).toBe(true);
    expect(p[1].nodes[0].state).toBe("current");
  });
});
