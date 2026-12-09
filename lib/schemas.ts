import { z } from "zod";
export const loginSchema = z.object({ email: z.string().email("Érvénytelen e-mail-cím"), password: z.string().min(1, "Add meg a jelszót") });
export const registerSchema = z.object({
  displayName: z.string().trim().min(2, "Legalább 2 karakter").max(40),
  email: z.string().email("Érvénytelen e-mail-cím"),
  password: z.string().min(8, "Legalább 8 karakter")
});
export const resetSchema = z.object({ email: z.string().email("Érvénytelen e-mail-cím") });
export const newPasswordSchema = z.object({ password: z.string().min(8, "Legalább 8 karakter") });

export const CONTINENTS = ["Afrika", "Antarktisz", "Ázsia", "Európa", "Észak-Amerika", "Óceánia", "Dél-Amerika"] as const;

/** Az admin űrlap az üres nem kötelező mezőket null-lá alakítja, ezért a séma elfogadja a null-t is. */
const optUrl = z.string().url("Érvénytelen URL (http:// vagy https:// kell)").nullable().optional().or(z.literal(""));
const optText = z.string().nullable().optional();

export const countrySchema = z.object({
  iso2: z.string().regex(/^[A-Za-z]{2}$/, "Az ISO-kód pontosan 2 betű (pl. HU)"),
  name_hu: z.string().trim().min(1, "A magyar név kötelező"),
  name_en: z.string().trim().min(1, "Az angol név kötelező"),
  continent: z.enum(CONTINENTS, { errorMap: () => ({ message: "Válassz kontinenst" }) }),
  source_url: optUrl, license: optText
});
export const categorySchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, "Az azonosító csak kisbetűt, számot és kötőjelet tartalmazhat"),
  name_hu: z.string().trim().min(1, "A név kötelező"), description: optText
});
const difficulty = z.number({ invalid_type_error: "A nehézség 1–3 közötti szám" }).int().min(1, "A nehézség 1–3 lehet").max(3, "A nehézség 1–3 lehet");
export const clueSchema = z.object({
  title: z.string().trim().min(1, "A cím kötelező"),
  country_id: z.string().uuid("Válassz országot"),
  category_id: z.string().uuid("Válassz kategóriát"),
  description: optText, tips: optText, difficulty, source_url: optUrl, license: optText
});
export const clueImageSchema = z.object({
  clue_id: z.string().uuid("Válassz tananyagot"),
  url: z.string().url("Érvénytelen kép URL"),
  alt_text: z.string().trim().min(1, "Az alternatív szöveg kötelező (akadálymentesség)"),
  attribution: optText, source_url: optUrl, license: optText
});
