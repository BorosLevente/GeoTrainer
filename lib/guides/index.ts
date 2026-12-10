import INDEX from "./guide-index.json";
import { GUIDE_LOADERS } from "./registry";

/** Plonk It országútmutatók (CC BY-NC-SA 4.0, a tulajdonos engedélyével), scripts/import-plonkit.mjs generálja. */
export interface GuideItem { id: string; kind: string; text: string[]; image: string | null; remote: string | null; imageLink: string | null }
export interface GuideStep { title: string; kind: string; items: GuideItem[]; text?: string[] }
export interface Guide { iso2: string; slug: string; title: string; continent: string; hero: string | null; updatedAt: string; source: string; license: string; steps: GuideStep[] }
export interface GuideIndexEntry { iso2: string; slug: string; title: string; continent: string; items: number; images: number }

export const GUIDE_INDEX = INDEX as GuideIndexEntry[];
export const hasGuide = (iso2: string) => !!GUIDE_LOADERS[iso2.toUpperCase()];

export async function loadGuide(iso2: string): Promise<Guide | null> {
  const load = GUIDE_LOADERS[iso2.toUpperCase()];
  return load ? ((await load()).default as Guide) : null;
}

/** Téma felismerése kulcsszavakból (kérdésgeneráláshoz és szűréshez). */
export const TOPICS: [string, string, RegExp][] = [
  ["bollard", "Útszéli oszlopok (bollardok)", /\bbollards?\b/i],
  ["pole", "Villanyoszlopok", /\b(utility|electricity|power) poles?\b|\bholey poles?\b/i],
  ["plate", "Rendszámok", /\blicen[cs]e plates?\b|\bplates? are\b/i],
  ["chevron", "Kanyarjelző táblák (chevronok)", /\bchevrons?\b/i],
  ["lines", "Útburkolati jelek", /\b(road )?lines?\b.*\b(white|yellow)\b|\b(white|yellow)\b.*\b(centre|center|outer|side) lines?\b/i],
  ["pedestrian", "Gyalogátkelő-táblák", /\bpedestrian\b/i],
  ["directional", "Irányjelző táblák", /\bdirectional signs?\b|\bdirection signs?\b/i],
  ["streetsign", "Utcanévtáblák", /\bstreet (name )?signs?\b/i],
  ["car", "Google-autó és kamera", /\b(google )?car\b|\bgeneration [1-4]\b|\bgen ?[1-4]\b/i],
  ["language", "Nyelv és írás", /\blanguage\b|\balphabet\b|\bscript\b|\bdiacritic/i],
  ["architecture", "Épületek", /\bhouses?\b|\broofs?\b|\barchitecture\b/i],
  ["phone", "Telefonszámok", /\bphone numbers?\b|\barea codes?\b/i],
  ["roadnumbers", "Útszámozás", /\broad numbers?\b|\bnumbered roads?\b|\bhighways?\b/i],
  ["landscape", "Táj és növényzet", /\b(landscape|vegetation|mountains?|hills?|forest|desert|palm)\b/i]
];
export const topicOf = (text: string): string | null => TOPICS.find(([, , re]) => re.test(text))?.[0] ?? null;
export const topicLabel = (key: string) => TOPICS.find(([k]) => k === key)?.[1] ?? key;
