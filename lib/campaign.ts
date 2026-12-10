/** Kampány: országonként lépkedő ösvény, egységenként záróteszttel. Tiszta logika (tesztelhető). */
export interface Unit { key: string; title: string; subtitle: string; color: string; countries: string[] }

export const UNITS: Unit[] = [
  { key: "ce", title: "Indulás: Közép-Európa", subtitle: "Otthonról indulunk", color: "#16a34a", countries: ["HU", "AT", "SK", "CZ", "PL", "DE", "LI"] },
  { key: "we", title: "Nyugat-Európa", subtitle: "Sárga rendszámok, vörös kerékpárutak", color: "#0ea5e9", countries: ["FR", "BE", "NL", "LU", "CH", "GB", "IE", "AD", "MC"] },
  { key: "se", title: "Dél-Európa", subtitle: "Napfény, olajfák, hegyi utak", color: "#f59e0b", countries: ["IT", "ES", "PT", "GR", "MT", "CY", "SM"] },
  { key: "bk", title: "Balkán", subtitle: "Cirill és latin betűk keverednek", color: "#8b5cf6", countries: ["SI", "HR", "BA", "RS", "ME", "AL", "MK", "BG", "RO", "XK"] },
  { key: "ne", title: "Észak és Kelet", subtitle: "Fenyvesek, sárga felezővonalak", color: "#e11d48", countries: ["DK", "NO", "SE", "FI", "IS", "EE", "LV", "LT", "UA", "BY", "MD", "RU", "TR"] },
  { key: "na", title: "Észak- és Közép-Amerika", subtitle: "Mérföldek és STOP/ALTO táblák", color: "#0ea5e9", countries: ["US", "CA", "MX", "GT", "CR", "PA", "DO", "PR"] },
  { key: "sa", title: "Dél-Amerika", subtitle: "Mercosur-rendszámok", color: "#16a34a", countries: ["BR", "AR", "CL", "UY", "PE", "BO", "EC", "CO"] },
  { key: "ea", title: "Kelet-Ázsia", subtitle: "Hangul, kandzsi, hagyományos írásjegyek", color: "#e11d48", countries: ["JP", "KR", "TW", "HK", "MN"] },
  { key: "sea", title: "Délkelet- és Dél-Ázsia", subtitle: "Kanyargós írások, bal oldali forgalom", color: "#f59e0b", countries: ["TH", "KH", "LA", "MY", "SG", "ID", "PH", "IN", "BD", "LK", "BT"] },
  { key: "me", title: "Közel-Kelet és Közép-Ázsia", subtitle: "Sivatag és sztyepp", color: "#8b5cf6", countries: ["IL", "JO", "AE", "QA", "KZ", "KG"] },
  { key: "af", title: "Afrika", subtitle: "Vörös földutak, szavanna", color: "#f59e0b", countries: ["ZA", "BW", "LS", "SZ", "NA", "KE", "UG", "RW", "GH", "NG", "SN", "TN"] },
  { key: "oc", title: "Óceánia", subtitle: "Kenguruk és maori helynevek", color: "#0ea5e9", countries: ["AU", "NZ"] }
];

export const PASS_STEP = 0.6;
export const PASS_TEST = 0.7;
export interface SessionResult { countries: string[]; answered: number; correct: number }
export type NodeState = "done" | "current" | "open" | "locked";
export interface PathNode { iso2: string; state: NodeState; best: number | null }
export interface PathUnit extends Unit { nodes: PathNode[]; test: { state: NodeState; best: number | null }; unlocked: boolean }

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** Az ösvény állapota a befejezett körök alapján (`available`: a ténylegesen létező országok). */
export function buildPath(results: SessionResult[], available: Set<string>): PathUnit[] {
  const best = (set: string[], min: number) => {
    let b: number | null = null;
    for (const r of results) if (r.answered >= min && same(r.countries, set)) b = Math.max(b ?? 0, r.correct / r.answered);
    return b;
  };
  let prevPassed = true; let currentGiven = false;
  return UNITS.map((u) => {
    const countries = u.countries.filter((c) => available.has(c));
    const unlocked = prevPassed;
    let prevDone = true;
    const nodes: PathNode[] = countries.map((iso2) => {
      const b = best([iso2], 3);
      const done = b !== null && b >= PASS_STEP;
      let state: NodeState = done ? "done" : unlocked && prevDone ? "open" : "locked";
      if (state === "open" && !currentGiven) { state = "current"; currentGiven = true; }
      prevDone = done;
      return { iso2, state, best: b };
    });
    const tb = countries.length ? best(countries, 5) : null;
    const passed = tb !== null && tb >= PASS_TEST;
    let tstate: NodeState = passed ? "done" : unlocked && nodes.every((n) => n.state === "done") ? "open" : "locked";
    if (tstate === "open" && !currentGiven) { tstate = "current"; currentGiven = true; }
    prevPassed = passed;
    return { ...u, countries, nodes, test: { state: tstate, best: tb }, unlocked };
  });
}
