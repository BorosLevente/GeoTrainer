import { COUNTRY_ALIASES } from "@/lib/geo/countries";
import { normalizeText } from "@/lib/practice/normalize";
import type { SourceRef } from "@/types/domain";
import { loadClues, loadComparisons, loadCountries, loadFullQuestions } from "../services/catalog";
import type { DataStore } from "../store/types";

/**
 * Ellenőrzött tudásbázis-keresés az AI-asszisztenshez (Master Spec 13): kizárólag JÓVÁHAGYOTT kérdésekből,
 * tananyagokból és összehasonlításokból. Az asszisztens csak ezekre hivatkozhat; ami itt nincs, arról nem állít tényt.
 */
export interface KnowledgeItem { n: number; kind: "kérdés" | "tananyag" | "összehasonlítás"; title: string; text: string; certainty: "fact" | "indicator"; sources: SourceRef[] }

const STOP = new Set(["hogy", "melyik", "milyen", "mit", "van", "egy", "az", "a", "es", "vagy", "the", "what", "which", "orszag", "orszagban", "hol", "miert", "mi", "kell", "lehet"]);
const tokens = (s: string) => normalizeText(s).split(" ").filter((w) => w.length > 2 && !STOP.has(w));

export async function retrieveKnowledge(store: DataStore, query: string, limit = 8): Promise<{ items: KnowledgeItem[]; countryIds: string[] }> {
  const [countries, questions, clues, comparisons] = await Promise.all([loadCountries(store), loadFullQuestions(store, { status: "approved" }), loadClues(store), loadComparisons(store)]);
  const q = normalizeText(query);
  const qTokens = new Set(tokens(query));
  const words = ` ${q} `;
  const mentioned = countries.filter((c) => {
    const names = [c.name_hu, c.name_en, ...(COUNTRY_ALIASES[c.iso2] ?? [])].map(normalizeText);
    // névelő-/ragtoleráns egyezés: a név szótöve (első 5 karakter, ill. teljes rövid név) szó elején
    return names.some((n) => n.length >= 3 && (words.includes(` ${n}`) || (n.length > 6 && words.includes(` ${n.slice(0, Math.max(5, n.length - 3))}`))));
  }).map((c) => c.id);
  // rövid kódok (rendszámjel, domain, hívószám) – nagybetűs vagy ponttal/pluszjellel kezdődő tokenek, szóhatáron
  const codes = [...new Set(query.match(/(?<![\p{L}\d])(?:[A-Z]{1,3}|\.[a-z]{2,3}|\+\d{1,4})(?![\p{L}\d])/gu) ?? [])];
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const codeRes = codes.map((c) => new RegExp(`(?<![\\p{L}\\d])${esc(c)}(?![\\p{L}\\d])`, "u"));
  const nameOf = (id: string) => countries.find((c) => c.id === id)?.name_hu ?? "?";
  const score = (text: string, countryIds: string[]) => {
    let s = countryIds.some((id) => mentioned.includes(id)) ? 5 : 0;
    for (const t of tokens(text)) if (qTokens.has(t)) s += 1;
    for (const re of codeRes) if (re.test(text)) s += 4;
    return s;
  };

  type Cand = Omit<KnowledgeItem, "n"> & { s: number };
  const cands: Cand[] = [];
  for (const x of questions) {
    const answer = x.type === "country" ? nameOf(x.countryIds[0]) : x.type === "multiple_choice" ? x.options.find((o) => o.is_correct)?.label ?? "" : x.type === "true_false" ? (x.correct_text === "igaz" ? "Igaz" : "Hamis") : x.correct_text ?? "";
    const s = score(`${x.prompt} ${x.explanation}`, x.countryIds);
    if (s > 0) cands.push({ s, kind: "kérdés", title: x.prompt, text: `Helyes válasz: ${answer}. ${x.explanation}`, certainty: x.certainty, sources: x.sources?.length ? x.sources : x.source_url ? [{ url: x.source_url }] : [] });
  }
  for (const c of clues) {
    const s = score(`${c.title} ${c.description} ${c.tips ?? ""}`, c.country_id ? [c.country_id] : []);
    if (s > 0) cands.push({ s, kind: "tananyag", title: c.title, text: [c.description, c.tips].filter(Boolean).join(" "), certainty: "indicator", sources: c.source_url ? [{ url: c.source_url }] : [] });
  }
  for (const c of comparisons) {
    const s = score(`${c.title} ${c.summary}`, [c.country_a_id, c.country_b_id]) + (mentioned.includes(c.country_a_id) && mentioned.includes(c.country_b_id) ? 5 : 0);
    if (s > 0) cands.push({ s, kind: "összehasonlítás", title: c.title, text: `${c.summary} ${c.differences.map((d) => `${d.topic}: ${nameOf(c.country_a_id)} – ${d.a}; ${nameOf(c.country_b_id)} – ${d.b}.`).join(" ")}`, certainty: "fact", sources: c.source_url ? [{ url: c.source_url }] : [] });
  }
  const items = cands.sort((a, b) => b.s - a.s).slice(0, limit).map(({ s: _s, ...rest }, i) => ({ ...rest, n: i + 1 }));
  return { items, countryIds: mentioned };
}
