import { countryNameEn, countryNameHu } from "@/lib/geo/countries";
import type {
  CategoryRow, ClueRow, CountryComparisonRow, CountryRow, QuestionCountryRow, QuestionOptionRow, QuestionRow, RegionRow, TableRows
} from "@/types/domain";
import { buildGuideQuestions, loadAllGuides } from "./guides";
import { LEFT_HAND, META_CLUES, REGIONAL_CLUES, WORLD_COUNTRY_FACTS, plonkitUrl } from "./meta";
import { CHOICE_FACTS, COMPARISON_FACTS, COUNTRY_FACTS, DE_REGIONS, FACT_LICENSE, HU_REGIONS, LETTER_FACTS, REGION_FACTS, SRC, TRUE_FALSE_FACTS } from "./facts";
import { stableId } from "./ids";

/** A 0003 + 0007 migrációk kategóriái (azonos slugok). */
export const CATEGORIES: [string, string, string][] = [
  ["driving-side", "Közlekedési oldal", "Bal- vagy jobbkormányos közlekedés"],
  ["bollards", "Útoszlopok és korlátok", "Útszéli terelőoszlopok, kilométerkövek, korlátok"],
  ["road-markings", "Útburkolati jelek", "Sávjelzések, szegélyvonalak, közlekedési szabályok"],
  ["signs", "Táblák", "Közlekedési és utcanév-táblák"],
  ["license-plates", "Rendszámok", "Rendszámformák, színek, nemzeti jelzések"],
  ["vegetation", "Növényzet és táj", "Jellegzetes növényzet, mezőgazdaság"],
  ["architecture", "Építészet", "Épülettípusok, tetők, településkép"],
  ["language-script", "Nyelv és írás", "Nyelvek, írásrendszerek, jellegzetes betűk"],
  ["car-meta", "Autó és kamera", "Street View-kamera és -autó jellegzetességei"],
  ["road-surface", "Útburkolat és útminőség", "Aszfalt, útszél, útminőség"],
  ["utility-poles", "Villanyoszlopok és közmű", "Oszloptípusok, vezetékek, közmű-infrastruktúra"],
  ["terrain-climate", "Domborzat és éghajlat", "Tájkép, domborzat, éghajlati jellegzetességek"],
  ["regional", "Regionális sajátosságok", "Országon belüli, régióra jellemző jegyek"],
  ["contact-info", "Telefonszámok és webcímek", "Hívószámok és internetes országkódok feliratokon"]
];

const T0 = "2026-01-01T00:00:00.000Z";
const cat = (slug: string) => stableId("category", slug);
export const countryId = (iso2: string) => stableId("country", iso2);
export const regionId = (code: string) => stableId("region", code);

type Seed = { [K in keyof TableRows]?: TableRows[K][] };

function question(key: string, p: Partial<QuestionRow> & Pick<QuestionRow, "type" | "prompt">): QuestionRow {
  return {
    id: stableId("question", key), category_id: null, image_url: null, image_alt: "", image_attribution: null, correct_text: null,
    accepted_answers: [], explanation: "", difficulty: 1, source_url: null, license: FACT_LICENSE, status: "approved", version: 1,
    region_id: null, tags: [], certainty: "fact", sources: [], streetview: null, location_key: null, media_license: null,
    submitted_by: null, reviewed_by: null, reviewed_at: T0, review_note: "Kezdeti kurált seed – kiadás előtt emberi lektorálás szükséges.",
    license_grant: false, created_at: T0, updated_at: T0, ...p
  };
}

/** A teljes kiinduló tartalom (demo módban ez az első induláskor létrejövő adatbázis; Supabase-hez SQL-be generálható). */
export function buildContentSeed(): Seed {
  const categories: CategoryRow[] = CATEGORIES.map(([slug, name_hu, description]) => ({ id: cat(slug), slug, name_hu, description, created_at: T0 }));

  const countries: CountryRow[] = COUNTRY_FACTS.map(([iso2, , , , continent, en]) => ({
    id: countryId(iso2), iso2, name_hu: countryNameHu(iso2) ?? iso2, name_en: en ?? countryNameEn(iso2) ?? iso2, continent,
    source_url: SRC.iso3166.url, license: "ISO 3166-1 kód; nevek: i18n-iso-countries (MIT, CLDR alapú); kontinens: UN M49",
    coverage_status: "unknown", rollout_phase: 1, created_at: T0, updated_at: T0
  }));
  for (const [iso2, , , , continent] of WORLD_COUNTRY_FACTS) countries.push({
    id: countryId(iso2), iso2, name_hu: countryNameHu(iso2) ?? iso2, name_en: countryNameEn(iso2) ?? iso2, continent,
    source_url: SRC.iso3166.url, license: "ISO 3166-1 kód; nevek: i18n-iso-countries (MIT, CLDR alapú); kontinens: UN M49",
    coverage_status: "unknown", rollout_phase: 2, created_at: T0, updated_at: T0
  });
  // Útmutatóval rendelkező, de még fel nem vett országok (Plonk It-import)
  const guides = loadAllGuides();
  for (const g of guides) if (!countries.some((c) => c.iso2 === g.iso2)) countries.push({
    id: countryId(g.iso2), iso2: g.iso2, name_hu: countryNameHu(g.iso2) ?? g.title, name_en: g.title, continent: g.continent,
    source_url: g.source, license: "ISO 3166-1 kód; útmutató: Plonk It (CC BY-NC-SA 4.0)", coverage_status: "unknown", rollout_phase: 3, created_at: T0, updated_at: T0
  });
  const name = (iso2: string) => countries.find((c) => c.iso2 === iso2)?.name_hu ?? iso2;

  const regions: RegionRow[] = [
    ...HU_REGIONS.map(([code, hu, en, kind]) => ({ code, hu, en, kind, country: "HU", src: SRC.huRegions.url })),
    ...DE_REGIONS.map(([code, hu, en, kind]) => ({ code, hu, en, kind, country: "DE", src: SRC.deRegions.url }))
  ].map((r) => ({ id: regionId(r.code), country_id: countryId(r.country), code: r.code, name_hu: r.hu, name_en: r.en, kind: r.kind, source_url: r.src, license: "ISO 3166-2 kód és hivatalos név", created_at: T0 }));

  const questions: QuestionRow[] = [];
  const qc: QuestionCountryRow[] = [];
  const options: QuestionOptionRow[] = [];
  const clues: ClueRow[] = [];
  const addCountryQ = (key: string, iso2: string, p: Partial<QuestionRow> & Pick<QuestionRow, "prompt">) => {
    const q = question(key, { type: "country", ...p });
    questions.push(q); qc.push({ question_id: q.id, country_id: countryId(iso2) });
  };

  for (const [iso2, plate, tld, phone] of COUNTRY_FACTS) {
    const n = name(iso2);
    addCountryQ(`plate-${iso2}`, iso2, {
      prompt: `Egy autón a „${plate}” nemzetközi gépjárműjelzés látható (az EU-s rendszám kék sávjában vagy külön ovális matricán). Melyik ország?`,
      category_id: cat("license-plates"), difficulty: plate.length === 1 ? 1 : 2, tags: ["nemzeti-jelzes"],
      explanation: `A „${plate}” ${n} nemzetközi gépjárműjelzése (a bécsi közúti közlekedési egyezmény szerinti megkülönböztető jelzés).`,
      sources: [SRC.plates], source_url: SRC.plates.url
    });
    if (tld) addCountryQ(`tld-${iso2}`, iso2, {
      prompt: `Egy reklámtáblán „…${tld}” végződésű webcím olvasható. Melyik ország internetes országkódja ez?`,
      category_id: cat("contact-info"), difficulty: 1, tags: ["domain"],
      explanation: `A ${tld} ${n} internetes országkód-legfelsőbb szintű tartománya (ccTLD).`, sources: [SRC.tld], source_url: SRC.tld.url
    });
    addCountryQ(`phone-${iso2}`, iso2, {
      prompt: `Egy cégtáblán „${phone}” kezdetű nemzetközi telefonszám áll. Melyik ország hívószáma ez?`,
      category_id: cat("contact-info"), difficulty: phone.length <= 3 ? 2 : 3, tags: ["hivoszam"],
      explanation: `A ${phone} ${n} nemzetközi hívószáma (ITU E.164).`, sources: [SRC.phone], source_url: SRC.phone.url
    });
    clues.push({
      id: stableId("clue", `quick-${iso2}`), country_id: countryId(iso2), category_id: cat("contact-info"),
      title: `Gyors azonosítók – ${n}`,
      description: `Nemzetközi gépjárműjelzés: ${plate} · Internetes országkód: ${tld ?? "nincs saját"} · Hívószám: ${phone}`,
      tips: "Feliratokon, reklámokon és rendszámokon ezek a kódok gyakran azonnal eldöntik az országot.",
      difficulty: 1, source_url: SRC.plates.url, license: FACT_LICENSE, created_at: T0, updated_at: T0
    });
  }

  // Európán kívüli, Street View által lefedett országok alapazonosítói
  for (const [iso2, plate, tld, phone] of WORLD_COUNTRY_FACTS) {
    const n = name(iso2);
    if (plate) addCountryQ(`plate-${iso2}`, iso2, {
      prompt: `Egy autón a „${plate}” nemzetközi gépjárműjelzés látható (ovális matricán vagy a rendszámon). Melyik ország?`,
      category_id: cat("license-plates"), difficulty: 3, tags: ["nemzeti-jelzes"],
      explanation: `A „${plate}” ${n} nemzetközi gépjárműjelzése (bécsi/genfi egyezmény szerinti megkülönböztető jelzés).`, sources: [SRC.plates], source_url: SRC.plates.url
    });
    addCountryQ(`tld-${iso2}`, iso2, {
      prompt: `Egy reklámtáblán „…${tld}” végződésű webcím olvasható. Melyik ország internetes országkódja ez?`,
      category_id: cat("contact-info"), difficulty: 2, tags: ["domain"],
      explanation: `A ${tld} ${n} internetes országkódja (ccTLD).`, sources: [SRC.tld], source_url: SRC.tld.url
    });
    if (phone) addCountryQ(`phone-${iso2}`, iso2, {
      prompt: `Egy cégtáblán „${phone}” kezdetű nemzetközi telefonszám áll. Melyik ország hívószáma ez?`,
      category_id: cat("contact-info"), difficulty: 3, tags: ["hivoszam"],
      explanation: `A ${phone} ${n} nemzetközi hívószáma (ITU E.164).`, sources: [SRC.phone], source_url: SRC.phone.url
    });
    clues.push({
      id: stableId("clue", `quick-${iso2}`), country_id: countryId(iso2), category_id: cat("contact-info"), title: `Gyors azonosítók – ${n}`,
      description: `Nemzetközi gépjárműjelzés: ${plate ?? "–"} · Internetes országkód: ${tld} · Hívószám: ${phone ?? "közös hívószám (pl. +1 vagy +7)"} · Közlekedés: ${LEFT_HAND.has(iso2) ? "bal oldali" : "jobb oldali"}`,
      tips: "Feliratokon, reklámokon és rendszámokon ezek a kódok gyakran azonnal eldöntik az országot.",
      difficulty: 1, source_url: plonkitUrl(iso2, countryNameEn(iso2) ?? iso2), license: FACT_LICENSE, created_at: T0, updated_at: T0
    });
  }

  // „Mi az ország X-e?” – fordított tényt kérdező, egyországos körben is értelmes kérdések
  const facts = new Map<string, { plate: string | null; tld: string | null; phone: string | null }>();
  for (const [iso2, plate, tld, phone] of COUNTRY_FACTS) facts.set(iso2, { plate, tld, phone });
  for (const [iso2, plate, tld, phone] of WORLD_COUNTRY_FACTS) facts.set(iso2, { plate, tld, phone });
  const contOf = (iso2: string) => countries.find((c) => c.iso2 === iso2)?.continent;
  const reverse: ["plate" | "tld" | "phone", string, string, string][] = [
    ["phone", "contact-info", "melyik a nemzetközi telefon-hívószáma? (Cégtáblákon, reklámokon gyakran látod.)", "hívószám"],
    ["tld", "contact-info", "melyik az internetes országkódja (webcímek vége)?", "internetes országkód"],
    ["plate", "license-plates", "melyik a nemzetközi gépjárműjelzése (a rendszám kék sávjában vagy ovális matricán)?", "gépjárműjelzés"]
  ];
  for (const [iso2, f] of facts) for (const [field, catSlug, ask, label] of reverse) {
    const value = f[field];
    if (!value) continue;
    const pool = [...facts].filter(([o, of]) => o !== iso2 && of[field] && of[field] !== value)
      .sort((a, b) => Number(contOf(b[0]) === contOf(iso2)) - Number(contOf(a[0]) === contOf(iso2)) || (a[0] < b[0] ? -1 : 1));
    const near = pool.filter(([o]) => contOf(o) === contOf(iso2));
    const step = Math.max(1, Math.floor(near.length / 3));
    const wrong = (near.length >= 3 ? [near[0], near[step], near[Math.min(near.length - 1, 2 * step)]] : pool.slice(0, 3)).map(([o, of]) => ({ o, v: of[field]! }));
    const key = `rev-${field}-${iso2}`;
    const q = question(key, {
      type: "multiple_choice", prompt: `${name(iso2)}: ${ask}`, category_id: cat(catSlug), difficulty: field === "tld" ? 2 : 3, tags: ["about-country", "forditott"],
      explanation: `${name(iso2)} ${label}e: ${value}. A többi lehetőség: ${wrong.map((w) => `${w.v} = ${name(w.o)}`).join(", ")}.`,
      sources: [field === "phone" ? SRC.phone : field === "tld" ? SRC.tld : SRC.plates], source_url: (field === "phone" ? SRC.phone : field === "tld" ? SRC.tld : SRC.plates).url
    });
    questions.push(q); qc.push({ question_id: q.id, country_id: countryId(iso2) });
    [{ o: iso2, v: value }, ...wrong].forEach((w, j) => options.push({ id: stableId("option", `${key}-${j}`), question_id: q.id, label: w.v, is_correct: j === 0, position: (j + iso2.charCodeAt(0)) % 4, explanation: j ? `${w.v}: ${name(w.o)}` : null }));
  }

  // Plonk It-útmutatókból generált kérdések
  for (const g of buildGuideQuestions(guides, name)) {
    const q = question(g.key, {
      type: "multiple_choice", prompt: g.prompt, category_id: cat(g.category), difficulty: g.difficulty, certainty: "indicator",
      explanation: g.explanation, sources: [{ url: g.source, title: "Plonk It országútmutató (CC BY-NC-SA 4.0)" }], source_url: g.source,
      license: "Plonk It (CC BY-NC-SA 4.0), a tulajdonos engedélyével", tags: [g.kind === "about" ? "about-country" : "which-country", "plonkit", g.topic]
    });
    questions.push(q); qc.push({ question_id: q.id, country_id: countryId(g.iso2) });
    g.options.forEach((o, j) => options.push({ id: stableId("option", `${g.key}-${o.iso2}`), question_id: q.id, label: o.label, is_correct: o.correct, position: j, explanation: o.correct ? null : `Ez ${name(o.iso2)} leírása/neve.` }));
  }

  // Közlekedési oldal: igaz/hamis minden országra
  for (const c of countries) {
    const left = LEFT_HAND.has(c.iso2);
    const q = question(`drive-${c.iso2}`, {
      type: "true_false", prompt: `${c.name_hu} területén a forgalom a bal oldalon halad.`, correct_text: left ? "igaz" : "hamis",
      category_id: cat("driving-side"), difficulty: 1, tags: ["kozlekedesi-oldal"],
      explanation: `${c.name_hu}: ${left ? "bal" : "jobb"} oldali közlekedés. A Street View-ban figyeld, melyik oldalon parkolnak és jönnek szembe az autók.`,
      sources: [SRC.traffic], source_url: SRC.traffic.url
    });
    questions.push(q); qc.push({ question_id: q.id, country_id: c.id });
  }

  // GeoGuessr-meta jegyek (bollardok, oszlopok, táblák, felfestés, rendszám, írás) – saját megfogalmazás
  const known = new Set(countries.map((c) => c.iso2));
  META_CLUES.forEach(([iso2, category, difficulty, desc, wrongCsv, certainty = "indicator", img], i) => {
    const wrong = wrongCsv.split(",");
    for (const w of [iso2, ...wrong]) if (!known.has(w)) throw new Error(`Ismeretlen ország a meta-jegyben: ${w}`);
    const key = `meta-${iso2.toLowerCase()}-${i}`;
    const n = name(iso2);
    const more = { url: plonkitUrl(iso2, countryNameEn(iso2) ?? iso2), title: `Plonkit – ${countryNameEn(iso2)} (további olvasnivaló)` };
    const q = question(key, {
      type: "multiple_choice", prompt: `${desc} Melyik ország a legvalószínűbb?`, category_id: cat(category), difficulty, certainty,
      image_url: img ? `/meta/${img}.svg` : null, image_alt: img ? `Saját illusztráció: ${desc}` : "", image_attribution: img ? "GeoTrainer saját rajz" : null,
      explanation: `${desc.replace(/\.$/, "")} – ez ${n} jellegzetes jele.${certainty === "indicator" ? ` Nem kizárólagos: ${wrong.map(name).join(", ")} esetében ez nem jellemző, de máshol előfordulhat, ezért más jelekkel együtt használd.` : ""}`,
      sources: [more], source_url: more.url, tags: ["meta", "which-country"]
    });
    questions.push(q); qc.push({ question_id: q.id, country_id: countryId(iso2) });
    const opts = [iso2, ...wrong];
    const rot = i % 4; // determinisztikus keverés
    opts.forEach((iso, j) => options.push({ id: stableId("option", `${key}-${iso}`), question_id: q.id, label: name(iso), is_correct: iso === iso2, position: (j + rot) % 4, explanation: null }));
    clues.push({
      id: stableId("clue", key), country_id: countryId(iso2), category_id: cat(category), title: desc.replace(/\.$/, ""),
      description: `${n}: ${desc}`, tips: certainty === "indicator" ? "Valószínűsítő jel – más jelekkel együtt használd." : "Erős, megbízható jel.",
      difficulty, source_url: more.url, license: FACT_LICENSE, created_at: T0, updated_at: T0
    });
  });

  // Regionális (országon belüli) jegyek
  REGIONAL_CLUES.forEach(([key, iso2, difficulty, prompt, correct, wrongs, explanation], i) => {
    const more = { url: plonkitUrl(iso2, countryNameEn(iso2) ?? iso2), title: `Plonkit – ${countryNameEn(iso2)} (további olvasnivaló)` };
    const q = question(`regional-${key}`, {
      type: "multiple_choice", prompt, category_id: cat("regional"), difficulty, certainty: "indicator", explanation,
      sources: [more], source_url: more.url, tags: ["regio", "meta"]
    });
    questions.push(q); qc.push({ question_id: q.id, country_id: countryId(iso2) });
    [correct, ...wrongs.split("|")].forEach((label, j) => options.push({ id: stableId("option", `regional-${key}-${j}`), question_id: q.id, label, is_correct: j === 0, position: (j + i) % 4, explanation: null }));
    clues.push({
      id: stableId("clue", `regional-${key}`), country_id: countryId(iso2), category_id: cat("regional"), title: `Regionális: ${correct}`,
      description: explanation, tips: null, difficulty, source_url: more.url, license: FACT_LICENSE, created_at: T0, updated_at: T0
    });
  });

  for (const l of LETTER_FACTS) {
    addCountryQ(`letters-${l.iso2}`, l.iso2, {
      prompt: `Egy útjelző táblán a következő betű(k) szerepel(nek): „${l.letters}”. Melyik ország nyelvére utal ez a legvalószínűbben?`,
      category_id: cat("language-script"), difficulty: l.difficulty, certainty: l.certainty, tags: ["betuk"],
      explanation: l.note, sources: [{ url: l.source }], source_url: l.source
    });
    clues.push({
      id: stableId("clue", `letters-${l.iso2}`), country_id: countryId(l.iso2), category_id: cat("language-script"),
      title: `Jellegzetes betűk: ${l.letters} (${l.language})`, description: l.note,
      tips: l.certainty === "indicator" ? "Valószínűsítő jel – más jelekkel együtt használd." : "Erős, megbízható jel.",
      difficulty: l.difficulty, source_url: l.source, license: FACT_LICENSE, created_at: T0, updated_at: T0
    });
  }

  questions.push(question("text-thorn", {
    type: "text", prompt: "Melyik nyelv ábécéjének betűje a „þ” (thorn)? Írd be a nyelv nevét!", correct_text: "izlandi",
    accepted_answers: ["izlandi nyelv", "icelandic"], category_id: cat("language-script"), difficulty: 2,
    explanation: "A þ a mai nemzeti nyelvek közül csak az izlandiban használatos.", sources: [{ url: "https://en.wikipedia.org/wiki/Icelandic_orthography" }]
  }));
  qc.push({ question_id: stableId("question", "text-thorn"), country_id: countryId("IS") });
  questions.push(question("text-o-u", {
    type: "text", prompt: "Melyik nyelvre utal a kettős ékezetes „ő” és „ű” betű? Írd be a nyelv nevét!", correct_text: "magyar",
    accepted_answers: ["magyar nyelv", "hungarian"], category_id: cat("language-script"), difficulty: 1,
    explanation: "A kettős ékezetes ő és ű csak a magyar ábécében szerepel.", sources: [{ url: "https://en.wikipedia.org/wiki/Hungarian_alphabet" }]
  }));
  qc.push({ question_id: stableId("question", "text-o-u"), country_id: countryId("HU") });

  for (const c of CHOICE_FACTS) {
    const q = question(`choice-${c.key}`, {
      type: "multiple_choice", prompt: c.prompt, category_id: cat(c.category), difficulty: c.difficulty, certainty: c.certainty,
      explanation: c.explanation, sources: [{ url: c.source }], source_url: c.source, tags: ["megkulonbozteto"]
    });
    questions.push(q);
    qc.push({ question_id: q.id, country_id: countryId(c.correct) });
    c.options.forEach((iso, i) => options.push({
      id: stableId("option", `${c.key}-${iso}`), question_id: q.id, label: name(iso), is_correct: iso === c.correct, position: i, explanation: c.wrong?.[iso] ?? null
    }));
    clues.push({
      id: stableId("clue", `choice-${c.key}`), country_id: countryId(c.correct), category_id: cat(c.category),
      title: c.prompt.replace(/ Melyik.*$/, "").replace(/ Az alábbi.*$/, ""), description: c.explanation, tips: null,
      difficulty: c.difficulty, source_url: c.source, license: FACT_LICENSE, created_at: T0, updated_at: T0
    });
  }

  for (const t of TRUE_FALSE_FACTS) {
    const q = question(`tf-${t.key}`, {
      type: "true_false", prompt: t.prompt, correct_text: t.truth ? "igaz" : "hamis", category_id: cat(t.category), difficulty: t.difficulty,
      explanation: t.explanation, sources: [{ url: t.source }], source_url: t.source
    });
    questions.push(q);
    for (const iso of t.countries) qc.push({ question_id: q.id, country_id: countryId(iso) });
  }

  for (const r of REGION_FACTS) {
    const q = question(`region-${r.key}`, {
      type: "region", prompt: r.prompt, region_id: regionId(r.region), category_id: cat(r.category), difficulty: r.difficulty,
      explanation: r.explanation, sources: [{ url: r.source }], source_url: r.source, tags: ["regio"]
    });
    questions.push(q);
    qc.push({ question_id: q.id, country_id: countryId(r.country) });
  }

  // Street View-jelöltek: csak VÁZLAT. Nem kerülnek gyakorlásba, amíg egy moderátor az API-s lefedettség-ellenőrzés után jóvá nem hagyja.
  const svCandidates: [string, string, number, number, string][] = [
    ["sv-hu-heroes-square", "HU", 47.515, 19.0775, "Budapest, Hősök tere környéke"],
    ["sv-fr-champs-elysees", "FR", 48.8698, 2.3075, "Párizs, Champs-Élysées"],
    ["sv-it-rome-via-del-corso", "IT", 41.9009, 12.4813, "Róma, Via del Corso"]
  ];
  for (const [key, iso2, lat, lng, place] of svCandidates) {
    addCountryQ(key, iso2, {
      prompt: "Nézz körül a Street View-panorámán! Melyik országban jársz?", streetview: { lat, lng, heading: 0, pitch: 0 },
      location_key: `${lat.toFixed(3)},${lng.toFixed(3)}`, status: "draft", reviewed_at: null, category_id: cat("car-meta"), difficulty: 1,
      review_note: `Jelölt helyszín (${place}). Jóváhagyás előtt: lefedettség-ellenőrzés (Street View Metadata API) és a helyszín kézi megtekintése.`,
      explanation: `A helyszín: ${place}.`, media_license: "Google Street View – a megjelenítés a Google Maps Platform feltételei szerint, a kép nem tárolható.",
      tags: ["streetview"]
    });
  }

  const comparisons: CountryComparisonRow[] = COMPARISON_FACTS.map((c) => ({
    id: stableId("comparison", `${c.a}-${c.b}`), country_a_id: countryId(c.a), country_b_id: countryId(c.b), title: c.title, summary: c.summary,
    differences: c.differences, source_url: SRC.plates.url, license: FACT_LICENSE, created_at: T0
  }));

  return {
    categories, countries, regions, questions, question_countries: qc, question_options: options, clues, country_comparisons: comparisons,
    app_settings: [
      { key: "gamification_enabled", value: true, updated_by: null, updated_at: T0 },
      { key: "leaderboard_enabled", value: false, updated_by: null, updated_at: T0 },
      { key: "community_submissions_enabled", value: true, updated_by: null, updated_at: T0 },
      { key: "ai_assistant_enabled", value: true, updated_by: null, updated_at: T0 }
    ]
  };
}
