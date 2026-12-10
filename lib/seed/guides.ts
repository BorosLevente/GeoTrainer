/**
 * Kérdésgenerálás a Plonk It-útmutatókból (CC BY-NC-SA 4.0, engedéllyel).
 *  - „about-country”: az ország ismert, a jellegzetességet kell felismerni (egyországos gyakorlásra is jó, nem triviális);
 *  - „which-country”: leírásból az országot kell kitalálni (csak többországos körben kerül elő).
 * Az országneveket és nemzetiségneveket a leírásokban „[X]”-re cseréljük, hogy ne árulják el a választ.
 */
import fs from "node:fs";
import path from "node:path";
import type { Guide, GuideIndexEntry } from "@/lib/guides";
import { topicLabel, topicOf } from "@/lib/guides";
import INDEX from "@/lib/guides/guide-index.json";

export const TOPIC_CATEGORY: Record<string, string> = {
  bollard: "bollards", pole: "utility-poles", plate: "license-plates", chevron: "signs", lines: "road-markings", pedestrian: "signs",
  directional: "signs", streetsign: "signs", car: "car-meta", language: "language-script", architecture: "architecture", phone: "contact-info",
  roadnumbers: "signs", landscape: "terrain-climate"
};
/** Témák, amelyek országonként összevethetők (leírás-választós kérdéshez). */
const COMPARABLE = new Set(["bollard", "pole", "plate", "chevron", "lines", "pedestrian", "directional", "streetsign", "car", "architecture", "language", "roadnumbers"]);

const DEMONYMS: Record<string, string[]> = {
  FR: ["French"], NL: ["Dutch", "Holland"], DK: ["Danish", "Dane"], GB: ["British", "English", "Scottish", "Welsh", "UK", "Britain", "England", "Scotland", "Wales"],
  CH: ["Swiss"], GR: ["Greek", "Hellenic"], IE: ["Irish"], PH: ["Filipino", "Philippine"], FI: ["Finnish", "Finn"], PL: ["Polish"], ES: ["Spanish", "Spaniard"],
  TR: ["Turkish", "Türkiye"], CZ: ["Czech"], SK: ["Slovak"], SI: ["Slovenian", "Slovene"], HR: ["Croatian", "Croat"], RS: ["Serbian", "Serb"],
  NZ: ["Kiwi", "New Zealand"], US: ["American", "U.S.", "USA", "United States"], ZA: ["South Africa"], KR: ["Korean", "South Korea"], AE: ["Emirati", "UAE"],
  LK: ["Sri Lanka"], LA: ["Lao", "Laotian"], KH: ["Khmer"], SE: ["Swedish", "Swede"], BA: ["Bosnian"], ME: ["Montenegrin"], MK: ["Macedonian"],
  AL: ["Albanian"], NO: ["Norwegian"], DE: ["German"], IS: ["Icelandic"], CY: ["Cypriot"], IL: ["Hebrew"], TH: ["Thai"], TW: ["Taiwanese"],
  HK: ["Hong Kong"], MY: ["Malaysian", "Malay"], ID: ["Indonesian"], DO: ["Dominican Republic"], PR: ["Puerto Rico"], CR: ["Costa Rica"]
};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function loadAllGuides(): Guide[] {
  const dir = path.join(process.cwd(), "lib", "guides", "data");
  return (INDEX as GuideIndexEntry[]).map((e) => JSON.parse(fs.readFileSync(path.join(dir, `${e.iso2}.json`), "utf8")) as Guide);
}

export function makeMasker(guides: Guide[]) {
  const words = new Set<string>();
  for (const g of guides) {
    words.add(g.title);
    if (g.title.length >= 5) words.add(g.title.slice(0, 4)); // pl. Hung→Hungarian, Japa→Japanese
    for (const d of DEMONYMS[g.iso2] ?? []) words.add(d);
  }
  const re = new RegExp(`\\b(${[...words].sort((a, b) => b.length - a.length).map(esc).join("|")})[\\p{L}'’]*`, "gu");
  return (t: string) => t.replace(re, "[X]");
}

export const plain = (t: string) => t.replace(/\*\*/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();

export interface GuideQuestionSpec {
  key: string; iso2: string; kind: "about" | "which"; topic: string; category: string; prompt: string;
  options: { label: string; correct: boolean; iso2: string }[]; explanation: string; source: string; difficulty: number;
}

/** Determinisztikus „véletlen” sorrend. */
function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
const keyOf = (x: unknown) => (typeof x === "object" && x && "iso2" in x ? String((x as { iso2: string }).iso2) + ((x as { label?: string }).label ?? "") : String(x));
/** Kulcsonként egyszer számolt hash szerinti rendezés (gyors). */
const pickOrder = <T,>(arr: T[], seed: string) => arr.map((x) => [hash(seed + keyOf(x)), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

export function buildGuideQuestions(guides: Guide[], nameHu: (iso2: string) => string): GuideQuestionSpec[] {
  const mask = makeMasker(guides);
  const cont = new Map(guides.map((g) => [g.iso2, g.continent]));
  // ország → téma → első bekezdés (maszkolva)
  const byTopic = new Map<string, { iso2: string; text: string; full: string[]; id: string; step: number }[]>();
  for (const g of guides) {
    const seen = new Set<string>();
    g.steps.forEach((s, si) => s.items.forEach((it) => {
      const first = it.text.find((t) => !t.startsWith("NOTE:"));
      if (!first) return;
      const topic = topicOf(first);
      if (!topic || seen.has(topic)) return; // országonként témánként az első (legfontosabb) tipp
      seen.add(topic);
      const text = mask(plain(first));
      if (text.length < 25 || text.length > 420) return;
      const list = byTopic.get(topic) ?? [];
      list.push({ iso2: g.iso2, text, full: it.text.map(plain), id: it.id, step: si });
      byTopic.set(topic, list);
    }));
  }
  const out: GuideQuestionSpec[] = [];
  for (const [topic, list] of byTopic) {
    for (const e of list) {
      const g = guides.find((x) => x.iso2 === e.iso2)!;
      const others = pickOrder(list.filter((o) => o.iso2 !== e.iso2 && o.text !== e.text), e.iso2 + topic)
        .sort((a, b) => Number(cont.get(b.iso2) === cont.get(e.iso2)) - Number(cont.get(a.iso2) === cont.get(e.iso2))).slice(0, 3);
      const explanation = `${nameHu(e.iso2)} – ${topicLabel(topic).toLowerCase()} (Plonk It, angol eredeti): ${e.full.join(" ")}`;
      const source = `${g.source}#${e.step + 1}`;
      if (COMPARABLE.has(topic) && others.length === 3) {
        out.push({
          key: `guide-about-${e.iso2}-${topic}`, iso2: e.iso2, kind: "about", topic, category: TOPIC_CATEGORY[topic] ?? "regional",
          prompt: `${nameHu(e.iso2)} – ${topicLabel(topic).toLowerCase()}: melyik leírás igaz erre az országra? (Az országneveket [X] helyettesíti.)`,
          options: pickOrder([{ label: e.text, correct: true, iso2: e.iso2 }, ...others.map((o) => ({ label: o.text, correct: false, iso2: o.iso2 }))], e.id),
          explanation, source, difficulty: 3
        });
      }
      // „Melyik ország?” – az opciók azonos kontinensről, ha lehet
      const pool = pickOrder(guides.filter((x) => x.iso2 !== e.iso2), e.id).sort((a, b) => Number(b.continent === g.continent) - Number(a.continent === g.continent)).slice(0, 3);
      out.push({
        key: `guide-which-${e.iso2}-${topic}`, iso2: e.iso2, kind: "which", topic, category: TOPIC_CATEGORY[topic] ?? "regional",
        prompt: `Melyik országra jellemző? „${e.text}”`,
        options: pickOrder([{ label: nameHu(e.iso2), correct: true, iso2: e.iso2 }, ...pool.map((x) => ({ label: nameHu(x.iso2), correct: false, iso2: x.iso2 }))], e.id + "w"),
        explanation, source, difficulty: 2
      });
    }
  }
  return out;
}
