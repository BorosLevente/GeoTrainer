/**
 * Kurált, ellenőrizhető európai kiinduló tényadatok (Master Spec 8. pont: Európa az első fázis).
 *
 * Szabályok:
 *  - Csak nyilvános, hivatalos vagy jól dokumentált forrásra visszavezethető, nem szerzői jogvédett TÉNYEK
 *    (nemzetközi gépjárműjelzés, internetes országkód, hívószám, ábécék betűi, közlekedési oldal, rendszámforma).
 *  - A szövegek saját megfogalmazások; harmadik fél (pl. Plonkit) tartalma NEM került átvételre.
 *  - Ahol a jel nem kizárólagos, a kérdés certainty = "indicator", és a magyarázat megnevezi a kivételeket.
 *  - Kiadás előtt minden tételt emberi lektornak ellenőriznie kell (docs/KNOWN_ISSUES.md).
 */

export const SRC = {
  plates: { url: "https://en.wikipedia.org/wiki/International_vehicle_registration_code", title: "International vehicle registration code (Wikipedia)" },
  tld: { url: "https://www.iana.org/domains/root/db", title: "IANA Root Zone Database" },
  phone: { url: "https://en.wikipedia.org/wiki/List_of_country_calling_codes", title: "List of country calling codes (Wikipedia, ITU E.164 alapján)" },
  traffic: { url: "https://en.wikipedia.org/wiki/Left-_and_right-hand_traffic", title: "Left- and right-hand traffic (Wikipedia)" },
  m49: { url: "https://unstats.un.org/unsd/methodology/m49/", title: "UN M49 – Standard country or area codes" },
  iso3166: { url: "https://www.iso.org/iso-3166-country-codes.html", title: "ISO 3166 Country Codes" },
  huRegions: { url: "https://en.wikipedia.org/wiki/ISO_3166-2:HU", title: "ISO 3166-2:HU (Wikipedia)" },
  deRegions: { url: "https://en.wikipedia.org/wiki/ISO_3166-2:DE", title: "ISO 3166-2:DE (Wikipedia)" },
  huPhone: { url: "https://en.wikipedia.org/wiki/Telephone_numbers_in_Hungary", title: "Telephone numbers in Hungary (Wikipedia)" },
  dePlates: { url: "https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Germany", title: "Vehicle registration plates of Germany (Wikipedia)" }
} as const;

export const FACT_LICENSE = "Saját szöveg; a tényadat forrása hivatkozva (tények nem állnak szerzői jogi védelem alatt).";

/** [ISO2, nemzetközi gépjárműjelzés, ccTLD (null: nincs), nemzetközi hívószám, M49 kontinens, angol rövid név (felülírás)] */
export type CountryFact = [string, string, string | null, string, "Európa" | "Ázsia", string?];
export const COUNTRY_FACTS: CountryFact[] = [
  ["AL", "AL", ".al", "+355", "Európa"], ["AD", "AND", ".ad", "+376", "Európa"], ["AT", "A", ".at", "+43", "Európa"],
  ["BY", "BY", ".by", "+375", "Európa"], ["BE", "B", ".be", "+32", "Európa"], ["BA", "BIH", ".ba", "+387", "Európa", "Bosnia and Herzegovina"],
  ["BG", "BG", ".bg", "+359", "Európa"], ["HR", "HR", ".hr", "+385", "Európa"], ["CZ", "CZ", ".cz", "+420", "Európa", "Czechia"],
  ["DK", "DK", ".dk", "+45", "Európa"], ["EE", "EST", ".ee", "+372", "Európa"], ["FI", "FIN", ".fi", "+358", "Európa"],
  ["FR", "F", ".fr", "+33", "Európa"], ["DE", "D", ".de", "+49", "Európa"], ["GR", "GR", ".gr", "+30", "Európa"],
  ["HU", "H", ".hu", "+36", "Európa"], ["IS", "IS", ".is", "+354", "Európa"], ["IE", "IRL", ".ie", "+353", "Európa"],
  ["IT", "I", ".it", "+39", "Európa"], ["LV", "LV", ".lv", "+371", "Európa"], ["LI", "FL", ".li", "+423", "Európa"],
  ["LT", "LT", ".lt", "+370", "Európa"], ["LU", "L", ".lu", "+352", "Európa"], ["MT", "M", ".mt", "+356", "Európa"],
  ["MD", "MD", ".md", "+373", "Európa", "Moldova"], ["MC", "MC", ".mc", "+377", "Európa"], ["ME", "MNE", ".me", "+382", "Európa"],
  ["NL", "NL", ".nl", "+31", "Európa"], ["MK", "NMK", ".mk", "+389", "Európa", "North Macedonia"], ["NO", "N", ".no", "+47", "Európa"],
  ["PL", "PL", ".pl", "+48", "Európa"], ["PT", "P", ".pt", "+351", "Európa"], ["RO", "RO", ".ro", "+40", "Európa"],
  ["RU", "RUS", ".ru", "+7", "Európa", "Russia"], ["SM", "RSM", ".sm", "+378", "Európa"], ["RS", "SRB", ".rs", "+381", "Európa"],
  ["SK", "SK", ".sk", "+421", "Európa"], ["SI", "SLO", ".si", "+386", "Európa"], ["ES", "E", ".es", "+34", "Európa"],
  ["SE", "S", ".se", "+46", "Európa"], ["CH", "CH", ".ch", "+41", "Európa"], ["UA", "UA", ".ua", "+380", "Európa"],
  ["GB", "UK", ".uk", "+44", "Európa"], ["XK", "RKS", null, "+383", "Európa"],
  // Az M49 szerint Nyugat-Ázsia, de földrajzilag és a GeoGuessrben gyakran Európával együtt gyakorolják:
  ["CY", "CY", ".cy", "+357", "Ázsia"], ["TR", "TR", ".tr", "+90", "Ázsia", "Türkiye"]
];

export interface LetterFact { iso2: string; letters: string; language: string; certainty: "fact" | "indicator"; note: string; source: string; difficulty: number }
export const LETTER_FACTS: LetterFact[] = [
  { iso2: "HU", letters: "ő, ű", language: "magyar", certainty: "fact", difficulty: 1, note: "A hosszú (kettős) ékezetes ő és ű az európai nemzeti nyelvek közül csak a magyarban használatos.", source: "https://en.wikipedia.org/wiki/Hungarian_alphabet" },
  { iso2: "PL", letters: "ł", language: "lengyel", certainty: "indicator", difficulty: 1, note: "Az ł a lengyel ábécé jellegzetes betűje; kisebbségi nyelvekben (kasub, szorb) is előfordul.", source: "https://en.wikipedia.org/wiki/Polish_alphabet" },
  { iso2: "CZ", letters: "ř, ů", language: "cseh", certainty: "indicator", difficulty: 2, note: "Az ř és a ů a cseh nyelvre jellemző; a szlovákban nincs ilyen betű (az ř a felső-szorbban is megvan).", source: "https://en.wikipedia.org/wiki/Czech_orthography" },
  { iso2: "SK", letters: "ľ, ô", language: "szlovák", certainty: "fact", difficulty: 2, note: "Az ľ és az ô a szlovák helyesírás betűi; a csehben nem fordulnak elő.", source: "https://en.wikipedia.org/wiki/Slovak_orthography" },
  { iso2: "IS", letters: "þ", language: "izlandi", certainty: "fact", difficulty: 1, note: "A þ (thorn) a mai nemzeti nyelvek közül csak az izlandiban használatos.", source: "https://en.wikipedia.org/wiki/Icelandic_orthography" },
  { iso2: "LT", letters: "ė", language: "litván", certainty: "fact", difficulty: 2, note: "Az ė a litván ábécé betűje; a lettben nincs.", source: "https://en.wikipedia.org/wiki/Lithuanian_orthography" },
  { iso2: "LV", letters: "ļ, ņ, ķ", language: "lett", certainty: "fact", difficulty: 2, note: "A vesszős ļ, ņ, ķ a lett helyesírásra jellemző; a litvánban nincs.", source: "https://en.wikipedia.org/wiki/Latvian_orthography" },
  { iso2: "TR", letters: "ğ, ı", language: "török", certainty: "indicator", difficulty: 2, note: "A ğ és a pont nélküli ı a török ábécé betűi (az azeriben is előfordulnak).", source: "https://en.wikipedia.org/wiki/Turkish_alphabet" },
  { iso2: "MT", letters: "ħ", language: "máltai", certainty: "fact", difficulty: 2, note: "A ħ a máltai ábécé betűje; más európai nemzeti nyelv nem használja.", source: "https://en.wikipedia.org/wiki/Maltese_alphabet" },
  { iso2: "PT", letters: "ã, õ", language: "portugál", certainty: "indicator", difficulty: 2, note: "Az ã a portugálra jellemző; az õ az észtben is előfordul, ezért az ã a megbízhatóbb jel.", source: "https://en.wikipedia.org/wiki/Portuguese_orthography" },
  { iso2: "ES", letters: "ñ", language: "spanyol", certainty: "indicator", difficulty: 1, note: "Az ñ a spanyol jellegzetes betűje (a galiciaiban is megvan, amely szintén Spanyolországban beszélt nyelv).", source: "https://en.wikipedia.org/wiki/Spanish_orthography" },
  { iso2: "BY", letters: "ў", language: "belarusz", certainty: "indicator", difficulty: 3, note: "A cirill ў a belarusz ábécé jellegzetes betűje; az orosz és az ukrán ábécében nincs.", source: "https://en.wikipedia.org/wiki/Belarusian_alphabet" },
  { iso2: "UA", letters: "ї, є", language: "ukrán", certainty: "indicator", difficulty: 3, note: "A ї és az є az ukrán cirill ábécé betűi; az oroszban és a belaruszban nincsenek.", source: "https://en.wikipedia.org/wiki/Ukrainian_alphabet" },
  { iso2: "MK", letters: "ѓ, ќ", language: "macedón", certainty: "fact", difficulty: 3, note: "Az ѓ és az ќ csak a macedón cirill ábécében szerepel.", source: "https://en.wikipedia.org/wiki/Macedonian_alphabet" }
];

/** Fix válaszlehetőségű, megkülönböztető kérdések (a lehetőségek közül szándékosan kimaradt a félreérthető ország). */
export interface ChoiceFact {
  key: string; prompt: string; options: string[]; correct: string; category: string; difficulty: number;
  certainty: "fact" | "indicator"; explanation: string; source: string; wrong?: Record<string, string>;
}
export const CHOICE_FACTS: ChoiceFact[] = [
  { key: "nl-yellow-plates", prompt: "Az autókon elöl és hátul is sárga alapú rendszámtábla látható, a bal szélén kék EU-sávval. Melyik ország a legvalószínűbb?",
    options: ["NL", "DE", "AT", "PL"], correct: "NL", category: "license-plates", difficulty: 1, certainty: "indicator",
    explanation: "Hollandiában az első és a hátsó rendszám is sárga. Luxemburgban szintén sárgák a rendszámok, ezért ott a felirat (pl. L betűjel) dönt; Németországban, Ausztriában és Lengyelországban fehér a rendszám.",
    source: "https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_the_Netherlands" },
  { key: "gb-white-yellow", prompt: "Az autók első rendszáma fehér, a hátsó sárga, és a forgalom a bal oldalon halad. Melyik ország?",
    options: ["GB", "IE", "FR", "NL"], correct: "GB", category: "license-plates", difficulty: 1, certainty: "indicator",
    explanation: "Az Egyesült Királyságban elöl fehér, hátul sárga a rendszám. Írországban mindkét rendszám fehér; Franciaország jobb oldali közlekedésű; Hollandiában mindkét rendszám sárga. (Cipruson is elöl fehér, hátul sárga a rendszám.)",
    source: "https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_the_United_Kingdom",
    wrong: { IE: "Írországban elöl és hátul is fehér a rendszám.", NL: "Hollandiában elöl is sárga a rendszám." } },
  { key: "be-red-characters", prompt: "A rendszámtábla fehér alapú, a karakterek pirosak. Melyik ország?",
    options: ["BE", "FR", "DE", "NL"], correct: "BE", category: "license-plates", difficulty: 1, certainty: "fact",
    explanation: "Belgiumban a rendszámok karakterei bordó/piros színűek fehér alapon – Európában ez egyedi.",
    source: "https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Belgium" },
  { key: "it-two-bands", prompt: "A rendszámtábla bal ÉS jobb szélén is kék sáv látható. Az alábbiak közül melyik ország?",
    options: ["IT", "ES", "DE", "PL"], correct: "IT", category: "license-plates", difficulty: 2, certainty: "indicator",
    explanation: "Az olasz rendszámon mindkét szélen kék sáv van (a jobb oldalin az évszám és opcionálisan a tartománykód). Franciaországban is van jobb oldali kék sáv (régiólogó és megyeszám), ezért az nem szerepel a lehetőségek között.",
    source: "https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Italy" },
  { key: "ch-no-eu-band", prompt: "A rendszámon nincs kék EU-sáv, viszont kantoncímer és kétbetűs kantonkód látható. Melyik ország?",
    options: ["CH", "AT", "DE", "IT"], correct: "CH", category: "license-plates", difficulty: 1, certainty: "fact",
    explanation: "Svájc nem EU-tag; rendszámain a kanton kétbetűs kódja és címere szerepel, EU-sáv nélkül.",
    source: "https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Switzerland" },
  { key: "mt-left", prompt: "Az alábbi országok közül melyikben közlekednek a bal oldalon?",
    options: ["MT", "IT", "GR", "HR"], correct: "MT", category: "driving-side", difficulty: 1, certainty: "fact",
    explanation: "Európában az Egyesült Királyság, Írország, Málta és Ciprus közlekedik a bal oldalon.", source: SRC.traffic.url },
  { key: "ie-left", prompt: "Melyik országban közlekednek a bal oldalon?",
    options: ["IE", "FR", "BE", "PT"], correct: "IE", category: "driving-side", difficulty: 1, certainty: "fact",
    explanation: "Írország bal oldali közlekedésű, mint az Egyesült Királyság, Málta és Ciprus.", source: SRC.traffic.url },
  { key: "cy-left", prompt: "Melyik országban közlekednek a bal oldalon?",
    options: ["CY", "GR", "TR", "BG"], correct: "CY", category: "driving-side", difficulty: 2, certainty: "fact",
    explanation: "Ciprus bal oldali közlekedésű; Görögország, Törökország és Bulgária jobb oldali.", source: SRC.traffic.url }
];

export interface TrueFalseFact { key: string; prompt: string; truth: boolean; category: string; difficulty: number; explanation: string; source: string; countries: string[] }
export const TRUE_FALSE_FACTS: TrueFalseFact[] = [
  { key: "ie-left-tf", prompt: "Írországban a bal oldalon közlekednek.", truth: true, category: "driving-side", difficulty: 1, countries: ["IE"], explanation: "Igaz: Írország bal oldali közlekedésű.", source: SRC.traffic.url },
  { key: "se-left-tf", prompt: "Svédországban a bal oldalon közlekednek.", truth: false, category: "driving-side", difficulty: 2, countries: ["SE"], explanation: "Hamis: Svédország 1967-ben áttért a jobb oldali közlekedésre (Dagen H).", source: SRC.traffic.url },
  { key: "it-bands-tf", prompt: "Az olasz rendszámtábla bal és jobb szélén is kék sáv van.", truth: true, category: "license-plates", difficulty: 2, countries: ["IT"], explanation: "Igaz: az 1999 óta kiadott olasz rendszámokon mindkét oldalon kék sáv látható.", source: "https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Italy" },
  { key: "sk-r-tf", prompt: "A szlovák nyelvben gyakori az ř betű.", truth: false, category: "language-script", difficulty: 2, countries: ["SK", "CZ"], explanation: "Hamis: az ř a cseh nyelv betűje; a szlovákra az ľ és az ô jellemző.", source: "https://en.wikipedia.org/wiki/Slovak_orthography" },
  { key: "ch-eu-band-tf", prompt: "A svájci rendszámokon kék EU-sáv látható.", truth: false, category: "license-plates", difficulty: 1, countries: ["CH"], explanation: "Hamis: Svájc nem EU-tag, rendszámain nincs EU-sáv.", source: "https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Switzerland" }
];

/** Régiók (ISO 3166-2). [kód, magyar név, angol/helyi név, típus] */
export const HU_REGIONS: [string, string, string, string][] = [
  ["HU-BU", "Budapest", "Budapest", "capital"], ["HU-BK", "Bács-Kiskun", "Bács-Kiskun", "county"], ["HU-BA", "Baranya", "Baranya", "county"],
  ["HU-BE", "Békés", "Békés", "county"], ["HU-BZ", "Borsod-Abaúj-Zemplén", "Borsod-Abaúj-Zemplén", "county"], ["HU-CS", "Csongrád-Csanád", "Csongrád-Csanád", "county"],
  ["HU-FE", "Fejér", "Fejér", "county"], ["HU-GS", "Győr-Moson-Sopron", "Győr-Moson-Sopron", "county"], ["HU-HB", "Hajdú-Bihar", "Hajdú-Bihar", "county"],
  ["HU-HE", "Heves", "Heves", "county"], ["HU-JN", "Jász-Nagykun-Szolnok", "Jász-Nagykun-Szolnok", "county"], ["HU-KE", "Komárom-Esztergom", "Komárom-Esztergom", "county"],
  ["HU-NO", "Nógrád", "Nógrád", "county"], ["HU-PE", "Pest", "Pest", "county"], ["HU-SO", "Somogy", "Somogy", "county"],
  ["HU-SZ", "Szabolcs-Szatmár-Bereg", "Szabolcs-Szatmár-Bereg", "county"], ["HU-TO", "Tolna", "Tolna", "county"], ["HU-VA", "Vas", "Vas", "county"],
  ["HU-VE", "Veszprém", "Veszprém", "county"], ["HU-ZA", "Zala", "Zala", "county"]
];
export const DE_REGIONS: [string, string, string, string][] = [
  ["DE-BW", "Baden-Württemberg", "Baden-Württemberg", "state"], ["DE-BY", "Bajorország", "Bavaria", "state"], ["DE-BE", "Berlin", "Berlin", "state"],
  ["DE-BB", "Brandenburg", "Brandenburg", "state"], ["DE-HB", "Bréma", "Bremen", "state"], ["DE-HH", "Hamburg", "Hamburg", "state"],
  ["DE-HE", "Hessen", "Hesse", "state"], ["DE-MV", "Mecklenburg-Elő-Pomeránia", "Mecklenburg-Western Pomerania", "state"],
  ["DE-NI", "Alsó-Szászország", "Lower Saxony", "state"], ["DE-NW", "Észak-Rajna-Vesztfália", "North Rhine-Westphalia", "state"],
  ["DE-RP", "Rajna-vidék-Pfalz", "Rhineland-Palatinate", "state"], ["DE-SL", "Saar-vidék", "Saarland", "state"], ["DE-SN", "Szászország", "Saxony", "state"],
  ["DE-ST", "Szász-Anhalt", "Saxony-Anhalt", "state"], ["DE-SH", "Schleswig-Holstein", "Schleswig-Holstein", "state"], ["DE-TH", "Türingia", "Thuringia", "state"]
];

export interface RegionFact { key: string; country: string; region: string; prompt: string; explanation: string; source: string; difficulty: number; category: string }
export const REGION_FACTS: RegionFact[] = [
  { key: "hu-1", country: "HU", region: "HU-BU", prompt: "Egy cégtáblán „(1)” körzetszámú vezetékes telefonszám áll. Melyik magyarországi területre utal?", explanation: "Az 1-es körzetszám Budapesté.", source: SRC.huPhone.url, difficulty: 2, category: "regional" },
  { key: "hu-52", country: "HU", region: "HU-HB", prompt: "Egy cégtáblán „(52)” körzetszámú vezetékes telefonszám áll. Melyik megyére utal?", explanation: "Az 52-es körzetszám Debrecen és környéke, Hajdú-Bihar vármegye.", source: SRC.huPhone.url, difficulty: 3, category: "regional" },
  { key: "hu-62", country: "HU", region: "HU-CS", prompt: "Egy cégtáblán „(62)” körzetszámú vezetékes telefonszám áll. Melyik megyére utal?", explanation: "A 62-es körzetszám Szeged és környéke, Csongrád-Csanád vármegye.", source: SRC.huPhone.url, difficulty: 3, category: "regional" },
  { key: "hu-72", country: "HU", region: "HU-BA", prompt: "Egy cégtáblán „(72)” körzetszámú vezetékes telefonszám áll. Melyik megyére utal?", explanation: "A 72-es körzetszám Pécs és környéke, Baranya vármegye.", source: SRC.huPhone.url, difficulty: 3, category: "regional" },
  { key: "hu-96", country: "HU", region: "HU-GS", prompt: "Egy cégtáblán „(96)” körzetszámú vezetékes telefonszám áll. Melyik megyére utal?", explanation: "A 96-os körzetszám Győr és környéke, Győr-Moson-Sopron vármegye.", source: SRC.huPhone.url, difficulty: 3, category: "regional" },
  { key: "hu-46", country: "HU", region: "HU-BZ", prompt: "Egy cégtáblán „(46)” körzetszámú vezetékes telefonszám áll. Melyik megyére utal?", explanation: "A 46-os körzetszám Miskolc és környéke, Borsod-Abaúj-Zemplén vármegye.", source: SRC.huPhone.url, difficulty: 3, category: "regional" },
  { key: "hu-22", country: "HU", region: "HU-FE", prompt: "Egy cégtáblán „(22)” körzetszámú vezetékes telefonszám áll. Melyik megyére utal?", explanation: "A 22-es körzetszám Székesfehérvár és környéke, Fejér vármegye.", source: SRC.huPhone.url, difficulty: 3, category: "regional" },
  { key: "de-m", country: "DE", region: "DE-BY", prompt: "Egy német rendszám „M” betűvel kezdődik. Melyik szövetségi államban van a kiadó hatóság?", explanation: "Az M München jelzése, amely Bajorország fővárosa.", source: SRC.dePlates.url, difficulty: 2, category: "license-plates" },
  { key: "de-hh", country: "DE", region: "DE-HH", prompt: "Egy német rendszám „HH” betűkkel kezdődik. Melyik szövetségi államhoz tartozik?", explanation: "A HH (Hansestadt Hamburg) Hamburg jelzése, amely önálló szövetségi állam.", source: SRC.dePlates.url, difficulty: 2, category: "license-plates" },
  { key: "de-k", country: "DE", region: "DE-NW", prompt: "Egy német rendszám „K” betűvel kezdődik. Melyik szövetségi államban van a kiadó hatóság?", explanation: "A K Köln jelzése, amely Észak-Rajna-Vesztfáliában fekszik.", source: SRC.dePlates.url, difficulty: 3, category: "license-plates" },
  { key: "de-s", country: "DE", region: "DE-BW", prompt: "Egy német rendszám „S” betűvel kezdődik. Melyik szövetségi államban van a kiadó hatóság?", explanation: "Az S Stuttgart jelzése, amely Baden-Württemberg fővárosa.", source: SRC.dePlates.url, difficulty: 3, category: "license-plates" },
  { key: "de-dd", country: "DE", region: "DE-SN", prompt: "Egy német rendszám „DD” betűkkel kezdődik. Melyik szövetségi államban van a kiadó hatóság?", explanation: "A DD Drezda jelzése, amely Szászország fővárosa.", source: SRC.dePlates.url, difficulty: 3, category: "license-plates" },
  { key: "de-h", country: "DE", region: "DE-NI", prompt: "Egy német rendszám „H” betűvel kezdődik. Melyik szövetségi államban van a kiadó hatóság?", explanation: "A H Hannover jelzése, amely Alsó-Szászország fővárosa.", source: SRC.dePlates.url, difficulty: 3, category: "license-plates" },
  { key: "de-b", country: "DE", region: "DE-BE", prompt: "Egy német rendszám „B” betűvel kezdődik. Melyik szövetségi államhoz tartozik?", explanation: "A B Berlin jelzése; Berlin önálló szövetségi állam.", source: SRC.dePlates.url, difficulty: 2, category: "license-plates" },
  { key: "de-f", country: "DE", region: "DE-HE", prompt: "Egy német rendszám „F” betűvel kezdődik. Melyik szövetségi államban van a kiadó hatóság?", explanation: "Az F Frankfurt am Main jelzése, amely Hessenben fekszik.", source: SRC.dePlates.url, difficulty: 3, category: "license-plates" }
];

export interface ComparisonFact { a: string; b: string; title: string; summary: string; differences: { topic: string; a: string; b: string }[] }
export const COMPARISON_FACTS: ComparisonFact[] = [
  { a: "CZ", b: "SK", title: "Csehország vs. Szlovákia", summary: "Hasonló táj és épületek; a feliratok betűi, a hívószám és a nemzeti jelzés dönt.",
    differences: [{ topic: "Jellegzetes betűk", a: "ř, ů", b: "ľ, ô, ä" }, { topic: "Hívószám", a: "+420", b: "+421" }, { topic: "Nemzetközi jelzés", a: "CZ", b: "SK" }, { topic: "Domain", a: ".cz", b: ".sk" }] },
  { a: "LT", b: "LV", title: "Litvánia vs. Lettország", summary: "A balti szomszédok nyelve eltérő betűket használ.",
    differences: [{ topic: "Jellegzetes betűk", a: "ė, ų, į", b: "ā, ļ, ņ, ķ" }, { topic: "Hívószám", a: "+370", b: "+371" }, { topic: "Nemzetközi jelzés", a: "LT", b: "LV" }, { topic: "Domain", a: ".lt", b: ".lv" }] },
  { a: "GB", b: "IE", title: "Egyesült Királyság vs. Írország", summary: "Mindkettő bal oldali közlekedésű; a rendszám színe és a feliratok segítenek.",
    differences: [{ topic: "Rendszám", a: "elöl fehér, hátul sárga", b: "elöl és hátul fehér" }, { topic: "Hívószám", a: "+44", b: "+353" }, { topic: "Nemzetközi jelzés", a: "UK", b: "IRL" }, { topic: "Domain", a: ".uk", b: ".ie" }] },
  { a: "BY", b: "UA", title: "Belarusz vs. Ukrajna", summary: "Mindkettő cirill írású; néhány betű egyedi.",
    differences: [{ topic: "Jellegzetes betűk", a: "ў", b: "ї, є" }, { topic: "Hívószám", a: "+375", b: "+380" }, { topic: "Nemzetközi jelzés", a: "BY", b: "UA" }, { topic: "Domain", a: ".by", b: ".ua" }] },
  { a: "NL", b: "BE", title: "Hollandia vs. Belgium", summary: "Szomszédos, részben azonos nyelvű országok; a rendszám színe azonnal eldönti.",
    differences: [{ topic: "Rendszám", a: "sárga alapú", b: "fehér alap, piros karakterek" }, { topic: "Hívószám", a: "+31", b: "+32" }, { topic: "Nemzetközi jelzés", a: "NL", b: "B" }, { topic: "Domain", a: ".nl", b: ".be" }] }
];
