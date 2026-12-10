/**
 * Plonk It országútmutatók importja (szöveg + képek), a Plonk It tulajdonosának engedélyével,
 * CC BY-NC-SA 4.0 feltételekkel (forrásmegjelölés a felületen). Futtatás: `node scripts/import-plonkit.mjs [ISO2 ...]`
 * Kimenet: lib/guides/data/<ISO2>.json, lib/guides/guide-index.json, public/guides/<ISO2>/*.webp (átméretezve).
 * Udvarias: oldalanként sorban, képeknél legfeljebb 4 párhuzamos letöltés; meglévő képet nem tölt le újra.
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import countries from "i18n-iso-countries";
import en from "i18n-iso-countries/langs/en.json" with { type: "json" };
countries.registerLocale(en);

const ROOT = path.resolve(import.meta.dirname, "..");
const BASE = "https://www.plonkit.net";
const UA = "Mozilla/5.0 (compatible; GeoTrainer-import/1.0)";

const EXISTING = "AL AD AT BY BE BA BG HR CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB XK CY TR US CA MX GT CR PA DO PR BR AR CL PE CO EC BO UY JP KR TW HK TH MY SG ID PH KH LA IN BD LK BT MN KZ KG IL JO AE QA ZA BW LS SZ NA KE UG RW GH NG SN TN AU NZ".split(" ");
const EXTRA = "GL FO GI IM JE VN NP LB OM PS MO MG RE CW BM VI GU AS MP CX UZ PK TZ ML EG BH VE PY HN SV NI JM BB TT BS SR GY BZ HT PG FJ WS TO VU CK PF NC AX SJ IO".split(" ");
const SLUG = {
  US: ["united-states", "usa"], GB: ["united-kingdom", "uk"], KR: ["south-korea"], CZ: ["czechia", "czech-republic"], RU: ["russia"],
  TW: ["taiwan"], HK: ["hong-kong"], MO: ["macau", "macao"], TR: ["turkey", "turkiye"], MK: ["north-macedonia"], BA: ["bosnia-and-herzegovina"],
  MD: ["moldova"], AE: ["united-arab-emirates", "uae"], ZA: ["south-africa"], NZ: ["new-zealand"], DO: ["dominican-republic"], CR: ["costa-rica"],
  PR: ["puerto-rico"], LK: ["sri-lanka"], LA: ["laos"], VN: ["vietnam"], BO: ["bolivia"], VE: ["venezuela"], SZ: ["eswatini", "swaziland"],
  PS: ["palestine"], IL: ["israel-west-bank", "israel"], XK: ["kosovo"], VI: ["us-virgin-islands", "united-states-virgin-islands"], AS: ["american-samoa"], MP: ["northern-mariana-islands"],
  CX: ["christmas-island"], FO: ["faroe-islands"], IM: ["isle-of-man"], CW: ["curacao"], RE: ["reunion"], TZ: ["tanzania"], AX: ["aland", "aland-islands"],
  SJ: ["svalbard"], IO: ["british-indian-ocean-territory"], PF: ["french-polynesia"], NC: ["new-caledonia"], PG: ["papua-new-guinea"],
  TT: ["trinidad-and-tobago"], VA: ["vatican-city"], SM: ["san-marino"], KG: ["kyrgyzstan"], CD: ["dr-congo"]
};
const CONT = { Europe: "Európa", Asia: "Ázsia", Africa: "Afrika", "North America": "Észak-Amerika", "South America": "Dél-Amerika", Oceania: "Óceánia", "Central America": "Észak-Amerika", Caribbean: "Észak-Amerika" };
const slugify = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");

async function fetchGuide(iso2) {
  const names = [...(SLUG[iso2] ?? []), slugify(countries.getName(iso2, "en", { select: "alias" }) ?? ""), slugify(countries.getName(iso2, "en") ?? "")].filter(Boolean);
  for (const slug of [...new Set(names)]) {
    let res = await fetch(`${BASE}/${slug}`, { headers: { "user-agent": UA } });
    for (let t = 0; t < 3 && (res.status === 429 || res.status === 403 || res.status >= 500); t++) {
      await new Promise((r) => setTimeout(r, 15000 * (t + 1))); // rátakorlát: várunk, majd újra
      res = await fetch(`${BASE}/${slug}`, { headers: { "user-agent": UA } });
    }
    if (!res.ok) continue;
    const m = (await res.text()).match(/<script id="__PRELOADED_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
    if (!m) continue;
    const d = JSON.parse(m[1]);
    if (d.success && d.data?.public?.steps && (!d.data.public.code || d.data.public.code.toUpperCase() === iso2)) return { slug, g: d.data.public };
  }
  return null;
}

async function saveImage(iso2, url, name, width) {
  const dir = path.join(ROOT, "public", "guides", iso2);
  const file = path.join(dir, `${name}.webp`);
  const pub = `/guides/${iso2}/${name}.webp`;
  try { await fs.access(file); return pub; } catch { /* még nincs */ }
  const res = await fetch(url.startsWith("http") ? url : BASE + url, { headers: { "user-agent": UA } });
  if (!res.ok) return null;
  await fs.mkdir(dir, { recursive: true });
  await sharp(Buffer.from(await res.arrayBuffer())).resize({ width, withoutEnlargement: true }).webp({ quality: 62 }).toFile(file);
  return pub;
}

async function pool(tasks, n) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < tasks.length) { const k = i++; out[k] = await tasks[k]().catch(() => null); } }));
  return out;
}

/** Képletöltés csak külön engedéllyel (PLONKIT_IMAGES=1): a Plonk It képei hotlink-védettek. */
const IMAGES = process.env.PLONKIT_IMAGES === "1";
const only = process.env.ONLY_MISSING === "1";
const want0 = process.argv.slice(2).length ? process.argv.slice(2) : [...EXISTING, ...EXTRA];
const have = new Set((await fs.readdir(path.join(ROOT, "lib", "guides", "data")).catch(() => [])).map((f) => f.slice(0, 2)));
const want = only ? want0.filter((c) => !have.has(c)) : want0;
await fs.mkdir(path.join(ROOT, "lib", "guides", "data"), { recursive: true });
const indexFile = path.join(ROOT, "lib", "guides", "guide-index.json");
const index = Object.fromEntries((JSON.parse(await fs.readFile(indexFile, "utf8").catch(() => "[]"))).map((e) => [e.iso2, e]));

for (const iso2 of want) {
  const found = await fetchGuide(iso2).catch(() => null);
  if (!found) { console.log(`– ${iso2}: nincs útmutató`); continue; }
  const { slug, g } = found;
  const steps = []; const jobs = [];
  for (const s of g.steps) {
    const step = { title: s.title, kind: s.kind, items: [], text: s.kind === "map" ? s.text ?? [] : undefined };
    for (const it of s.items ?? []) {
      const img = it.kind === "centeredImage" ? { imageUrl: it.imageUrl, width: 1 } : it.data?.image;
      const item = { id: it.id, kind: it.kind, text: it.data?.text ?? [], image: null, remote: img?.imageUrl ?? null, imageLink: img?.imageLink ?? null };
      if (IMAGES && img?.imageUrl) jobs.push(async () => { item.image = await saveImage(iso2, img.imageUrl, it.id, it.kind === "centeredImage" ? 1200 : 640); });
      step.items.push(item);
    }
    steps.push(step);
  }
  let hero = null;
  if (IMAGES && g.heroImage) jobs.push(async () => { hero = await saveImage(iso2, g.heroImage, "hero", 1000); });
  await pool(jobs, 4);
  const continent = CONT[g.cat?.[0]] ?? "Egyéb";
  const doc = { iso2, slug, title: g.title, continent, hero, updatedAt: g.updatedAt, source: `${BASE}/${slug}`, license: "CC BY-NC-SA 4.0 · © Plonk It", steps };
  await fs.writeFile(path.join(ROOT, "lib", "guides", "data", `${iso2}.json`), JSON.stringify(doc));
  const items = steps.reduce((n, s) => n + s.items.length, 0);
  index[iso2] = { iso2, slug, title: g.title, continent, items, images: steps.reduce((n, s) => n + s.items.filter((i) => i.image).length, 0) };
  console.log(`✓ ${iso2} ${slug}: ${items} tipp`);
  await new Promise((r) => setTimeout(r, 1500));
}
await fs.writeFile(indexFile, JSON.stringify(Object.values(index).sort((a, b) => a.iso2.localeCompare(b.iso2)), null, 1));
// betöltő-registry (statikus import-térkép, hogy a bundler minden fájlt felvegyen)
const reg = Object.keys(index).sort().map((k) => `  ${k}: () => import("./data/${k}.json"),`).join("\n");
await fs.writeFile(path.join(ROOT, "lib", "guides", "registry.ts"), `// Generált fájl (scripts/import-plonkit.mjs) – ne szerkeszd kézzel.\nexport const GUIDE_LOADERS: Record<string, () => Promise<{ default: unknown }>> = {\n${reg}\n};\n`);
console.log(`Kész: ${Object.keys(index).length} ország.`);
