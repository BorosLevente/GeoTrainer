import { z } from "zod";
import { normalizeText } from "@/lib/practice/normalize";

export const QUESTION_TYPES = ["image", "multiple_choice", "true_false", "text"] as const;
export type QType = (typeof QUESTION_TYPES)[number];

export interface OptionInput { label: string; is_correct: boolean }
export interface QuestionInput {
  id?: string | null;
  type: QType;
  prompt: string;
  category_id: string | null;
  country_ids: string[];
  difficulty: number;
  image_url: string;
  image_alt: string;
  image_attribution: string;
  options: OptionInput[];
  correct_text: string;
  accepted_answers: string[];
  explanation: string;
  source_url: string;
  license: string;
}

export const emptyQuestion = (): QuestionInput => ({
  id: null, type: "multiple_choice", prompt: "", category_id: null, country_ids: [], difficulty: 1,
  image_url: "", image_alt: "", image_attribution: "",
  options: [{ label: "", is_correct: true }, { label: "", is_correct: false }],
  correct_text: "", accepted_answers: [], explanation: "", source_url: "", license: ""
});

const optionalUrl = z.string().trim().refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Érvénytelen URL (http:// vagy https:// kell)");

const base = z.object({
  id: z.string().uuid().nullable().optional(),
  type: z.enum(QUESTION_TYPES),
  prompt: z.string().trim().min(3, "A kérdés szövege legalább 3 karakter."),
  category_id: z.string().uuid().nullable(),
  country_ids: z.array(z.string().uuid()).min(1, "Legalább egy kapcsolódó ország kötelező."),
  difficulty: z.number().int().min(1, "A nehézség 1–3 lehet.").max(3, "A nehézség 1–3 lehet."),
  image_url: optionalUrl,
  image_alt: z.string().max(300),
  image_attribution: z.string().max(300),
  options: z.array(z.object({ label: z.string(), is_correct: z.boolean() })),
  correct_text: z.string(),
  accepted_answers: z.array(z.string()),
  explanation: z.string().max(2000),
  source_url: optionalUrl,
  license: z.string().max(200)
});

/** Kérdés validációja típusfüggő szabályokkal. Az adatbázis RPC ugyanezeket újra ellenőrzi. */
export const questionSchema = base.superRefine((q, ctx) => {
  const add = (message: string, path: (string | number)[]) => ctx.addIssue({ code: z.ZodIssueCode.custom, message, path });
  const usesOptions = q.type === "multiple_choice" || (q.type === "image" && q.options.some((o) => o.label.trim() !== ""));
  if (usesOptions) {
    const opts = q.options;
    if (opts.length < 2) add("Legalább két válaszlehetőség kell.", ["options"]);
    if (opts.some((o) => o.label.trim() === "")) add("A válaszlehetőségek nem lehetnek üresek.", ["options"]);
    const labels = opts.map((o) => normalizeText(o.label));
    if (new Set(labels).size !== labels.length) add("A válaszlehetőségek nem ismétlődhetnek.", ["options"]);
    if (opts.filter((o) => o.is_correct).length !== 1) add("Pontosan egy helyes válaszlehetőséget jelölj ki.", ["options"]);
  }
  if (q.type === "image") {
    if (q.image_url.trim() === "") add("Képes kérdéshez kép (URL vagy feltöltés) kell.", ["image_url"]);
    if (!usesOptions && q.correct_text.trim() === "") add("Add meg a helyes választ, vagy vegyél fel válaszlehetőségeket.", ["correct_text"]);
  }
  if (q.type === "true_false" && !["igaz", "hamis"].includes(q.correct_text.trim().toLowerCase())) add("Jelöld ki, hogy az állítás igaz vagy hamis.", ["correct_text"]);
  if (q.type === "text" && q.correct_text.trim() === "") add("A szöveges kérdéshez helyes válasz kell.", ["correct_text"]);
  if (q.image_url.trim() !== "" && q.image_alt.trim() === "") add("Add meg a kép alternatív szövegét (akadálymentesség).", ["image_alt"]);
});

export type ValidationResult = { ok: true; value: QuestionInput } | { ok: false; errors: string[] };

export function validateQuestion(input: QuestionInput): ValidationResult {
  const r = questionSchema.safeParse(input);
  if (r.success) return { ok: true, value: normalizeQuestion(input) };
  return { ok: false, errors: [...new Set(r.error.issues.map((i) => i.message))] };
}

/** A típushoz nem tartozó mezők kinullázása, szövegek tisztítása – ugyanazt tükrözi, mint az RPC. */
export function normalizeQuestion(q: QuestionInput): QuestionInput {
  const usesOptions = q.type === "multiple_choice" || (q.type === "image" && q.options.some((o) => o.label.trim() !== ""));
  return {
    ...q,
    prompt: q.prompt.trim(),
    country_ids: [...new Set(q.country_ids)],
    options: usesOptions ? q.options.map((o) => ({ label: o.label.trim(), is_correct: o.is_correct })) : [],
    correct_text: q.type === "true_false" ? q.correct_text.trim().toLowerCase() : usesOptions ? "" : q.correct_text.trim(),
    accepted_answers: q.type === "text" || (q.type === "image" && !usesOptions) ? cleanAccepted(q.accepted_answers, q.correct_text) : [],
    image_url: q.image_url.trim()
  };
}

/** Elfogadott válaszok: üres és (normalizálva) ismétlődő elemek, valamint a fő válasz duplikátuma kiszűrve. */
export function cleanAccepted(list: string[], main = ""): string[] {
  const seen = new Set<string>(main ? [normalizeText(main)] : []);
  const out: string[] = [];
  for (const raw of list) {
    const v = raw.trim(); const n = normalizeText(v);
    if (!v || seen.has(n)) continue;
    seen.add(n); out.push(v);
  }
  return out;
}

/** Az RPC (`admin_save_question`) bemeneti JSON-ja. */
export function toRpcPayload(q: QuestionInput) {
  const n = normalizeQuestion(q);
  return {
    id: n.id ?? null, type: n.type, prompt: n.prompt, category_id: n.category_id, country_ids: n.country_ids,
    difficulty: n.difficulty, image_url: n.image_url, image_alt: n.image_alt.trim(), image_attribution: n.image_attribution.trim(),
    options: n.options, correct_text: n.correct_text, accepted_answers: n.accepted_answers,
    explanation: n.explanation.trim(), source_url: n.source_url.trim(), license: n.license.trim()
  };
}

/** Adatbázis-sor (kapcsolatokkal) → szerkeszthető űrlapállapot. */
export function questionFromRow(row: any): QuestionInput {
  const opts = [...(row.question_options ?? [])].sort((a: any, b: any) => a.position - b.position)
    .map((o: any) => ({ label: o.label as string, is_correct: !!o.is_correct }));
  return {
    id: row.id, type: row.type, prompt: row.prompt, category_id: row.category_id ?? null,
    country_ids: (row.question_countries ?? []).map((x: any) => x.country_id),
    difficulty: row.difficulty, image_url: row.image_url ?? "", image_alt: row.image_alt ?? "", image_attribution: row.image_attribution ?? "",
    options: opts.length ? opts : emptyQuestion().options, correct_text: row.correct_text ?? "", accepted_answers: row.accepted_answers ?? [],
    explanation: row.explanation ?? "", source_url: row.source_url ?? "", license: row.license ?? ""
  };
}

/** Képfeltöltés kliensoldali előellenőrzése (a bucket szerveroldalon is korlátoz). */
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const IMAGE_MIME_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!IMAGE_MIME_EXT[file.type]) return "Csak JPEG, PNG vagy WebP kép tölthető fel.";
  if (file.size > IMAGE_MAX_BYTES) return "A kép legfeljebb 2 MB lehet.";
  if (file.size === 0) return "A fájl üres.";
  return null;
}
