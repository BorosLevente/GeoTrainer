import countries from "i18n-iso-countries";
import hu from "i18n-iso-countries/langs/hu.json";
import en from "i18n-iso-countries/langs/en.json";

countries.registerLocale(hu);
countries.registerLocale(en);

/** Ország neve ISO 3166-1 alpha-2 kód alapján (forrás: i18n-iso-countries, MIT; CLDR/ISO alapú). */
export const countryNameHu = (iso2: string): string | undefined => countries.getName(iso2, "hu") || undefined;
export const countryNameEn = (iso2: string): string | undefined => countries.getName(iso2, "en") || undefined;

/** A világtérkép (world-atlas, ISO 3166-1 numerikus azonosítók) és az alpha-2 kód összekötése. */
export function numericToIso2(numeric: string | number | undefined, name?: string): string | undefined {
  if (numeric === undefined || numeric === null || numeric === "") return name === "Kosovo" ? "XK" : undefined;
  return countries.numericToAlpha2(String(numeric).padStart(3, "0")) || undefined;
}

/** Szabad válaszhoz elfogadott további nevek (köznyelvi/korábbi elnevezések). Kisbetűs, ékezetes alak; a normalizálás az összehasonlításkor történik. */
export const COUNTRY_ALIASES: Record<string, string[]> = {
  GB: ["Nagy-Britannia", "Britannia", "UK", "United Kingdom", "Great Britain", "Egyesült Királyság"],
  CZ: ["Cseh Köztársaság", "Czech Republic", "Csehország", "Czechia"],
  NL: ["Holland", "Netherlands", "Holland Királyság"],
  BY: ["Belarusz", "Fehéroroszország", "Belarus"],
  MK: ["Macedónia", "North Macedonia", "Észak-Macedónia"],
  MD: ["Moldávia", "Moldova"],
  RU: ["Russia", "Oroszország"],
  TR: ["Turkey", "Türkiye", "Törökország"],
  VA: ["Vatikán", "Vatican", "Vatikánváros"],
  BA: ["Bosznia", "Bosnia"],
  XK: ["Koszovó", "Kosovo"],
  CH: ["Svájc", "Switzerland"],
  DE: ["Németország", "Germany"],
  IE: ["Írország", "Ireland", "Ír Köztársaság"]
};
