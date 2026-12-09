import { z } from "zod";
import { normalizeText } from "@/lib/practice/normalize";
import type { QuestionStatus } from "@/types/domain";

/**
 * Közösségi kérdésbeküldés és moderáció (Master Spec 12, Phase 6).
 * Formai validáció (zod), duplikáció-ellenőrzés és a státuszátmenetek szabályai – tiszta, tesztelt logika.
 */
const url = z.string().trim().url("Érvénytelen URL (http:// vagy https://)").refine((u) => /^https?:\/\//i.test(u), "Csak http(s) URL engedélyezett");

export const questionDraftSchema = z.object({
  type: z.enum(["country", "multiple_choice", "true_false", "text", "region"], { errorMap: () => ({ message: "Válassz kérdéstípust" }) }),
  prompt: z.string().trim().min(10, "A kérdés legalább 10 karakter").max(500, "Legfeljebb 500 karakter"),
  category_id: z.string().uuid("Válassz kategóriát"),
  difficulty: z.number().int().min(1).max(3),
  certainty: z.enum(["fact", "indicator"]),
  country_ids: z.array(z.string().uuid()).max(10).default([]),
  region_id: z.string().uuid().nullable().optional(),
  options: z.array(z.object({ label: z.string().trim().min(1, "Üres válaszlehetőség").max(120), is_correct: z.boolean(), explanation: z.string().trim().max(400).nullable().optional() })).max(6).default([]),
  correct_text: z.string().trim().max(120).nullable().optional(),
  accepted_answers: z.array(z.string().trim().min(1).max(120)).max(10).default([]),
  explanation: z.string().trim().min(20, "A magyarázat legalább 20 karakter – adjon oktatási értéket").max(2000),
  sources: z.array(z.object({ url, title: z.string().trim().max(200).optional() })).min(1, "Legalább egy ellenőrizhető forrás kötelező").max(5),
  image_url: z.union([url, z.literal("")]).nullable().optional(),
  image_alt: z.string().trim().max(300).optional().default(""),
  media_license: z.string().trim().max(300).nullable().optional(),
  streetview: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), heading: z.number().min(0).max(360).optional(), pitch: z.number().min(-90).max(90).optional() }).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  license_grant: z.boolean().default(false)
}).superRefine((q, ctx) => {
  const err = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
  if (q.type === "country" && q.country_ids.length !== 1) err("country_ids", "Ország-kérdéshez pontosan egy helyes ország kell");
  if (q.type !== "country" && q.type !== "region" && q.country_ids.length < 1) err("country_ids", "Legalább egy kapcsolódó ország kötelező");
  if (q.type === "region") {
    if (!q.region_id) err("region_id", "Régió-kérdéshez válaszd ki a helyes régiót");
    if (q.country_ids.length !== 1) err("country_ids", "Régió-kérdéshez pontosan egy ország kell");
  }
  if (q.type === "multiple_choice") {
    if (q.options.length < 2) err("options", "Legalább két válaszlehetőség kell");
    if (q.options.filter((o) => o.is_correct).length !== 1) err("options", "Pontosan egy helyes válaszlehetőség kell");
    const labels = q.options.map((o) => normalizeText(o.label));
    if (new Set(labels).size !== labels.length) err("options", "Két válaszlehetőség azonos");
  }
  if (q.type === "true_false" && !["igaz", "hamis"].includes((q.correct_text ?? "").toLowerCase())) err("correct_text", "Az igaz-hamis kérdés helyes válasza „igaz” vagy „hamis”");
  if (q.type === "text" && !q.correct_text) err("correct_text", "A szöveges kérdéshez helyes válasz kell");
  if (q.image_url && !q.media_license) err("media_license", "Képhez kötelező a felhasználási licenc / jogosultság megadása");
});
export type QuestionDraft = z.infer<typeof questionDraftSchema>;

/** Token-halmaz Jaccard-hasonlóság a normalizált kérdésszövegek között. */
export function similarity(a: string, b: string): number {
  const ta = new Set(normalizeText(a).split(" ").filter((w) => w.length > 2));
  const tb = new Set(normalizeText(b).split(" ").filter((w) => w.length > 2));
  if (!ta.size || !tb.size) return normalizeText(a) === normalizeText(b) ? 1 : 0;
  let inter = 0; for (const w of ta) if (tb.has(w)) inter++;
  return inter / (ta.size + tb.size - inter);
}

export interface DuplicateCandidate { id: string; prompt: string; type: string; answerKey: string; status: QuestionStatus }
export interface DuplicateHit { id: string; prompt: string; similarity: number; level: "duplicate" | "similar" }

/** answerKey: a helyes válasz azonosítója (ország/régió ID vagy normalizált szöveg) – azonos válasz + nagyon hasonló szöveg = duplikátum. */
export function findDuplicates(draft: { prompt: string; type: string; answerKey: string; id?: string }, existing: DuplicateCandidate[]): DuplicateHit[] {
  const hits: DuplicateHit[] = [];
  for (const e of existing) {
    if (e.id === draft.id || e.status === "archived" || e.status === "rejected") continue;
    const s = similarity(draft.prompt, e.prompt);
    const sameAnswer = e.answerKey === draft.answerKey && e.type === draft.type;
    if ((s >= 0.8 && sameAnswer) || s >= 0.97) hits.push({ id: e.id, prompt: e.prompt, similarity: s, level: "duplicate" });
    else if (s >= 0.6) hits.push({ id: e.id, prompt: e.prompt, similarity: s, level: "similar" });
  }
  return hits.sort((a, b) => b.similarity - a.similarity).slice(0, 5);
}

export type ModerationAction = "submit" | "approve" | "reject" | "archive" | "restore" | "withdraw";
export interface Actor { id: string; isModerator: boolean; isAdmin: boolean }

/** A státuszátmenetek szabályai. Saját beküldést senki sem hagyhat jóvá (a kliens kérésének módosításával sem). */
export function canTransition(action: ModerationAction, q: { status: QuestionStatus; submitted_by: string | null }, actor: Actor): { ok: true; to: QuestionStatus } | { ok: false; reason: string } {
  const own = q.submitted_by !== null && q.submitted_by === actor.id;
  switch (action) {
    case "submit":
      if (!own) return { ok: false, reason: "Csak a saját vázlatodat küldheted be." };
      if (q.status !== "draft" && q.status !== "rejected") return { ok: false, reason: "Csak vázlat vagy elutasított kérdés küldhető be." };
      return { ok: true, to: "pending_review" };
    case "withdraw":
      if (!own) return { ok: false, reason: "Csak a saját beküldésedet vonhatod vissza." };
      if (q.status !== "pending_review") return { ok: false, reason: "Csak ellenőrzésre váró kérdés vonható vissza." };
      return { ok: true, to: "draft" };
    case "approve":
      if (!actor.isModerator) return { ok: false, reason: "Ehhez moderátori jogosultság kell." };
      if (own && !actor.isAdmin) return { ok: false, reason: "Saját beküldést nem hagyhatsz jóvá." };
      if (q.status !== "pending_review") return { ok: false, reason: "Csak ellenőrzésre váró kérdés hagyható jóvá." };
      return { ok: true, to: "approved" };
    case "reject":
      if (!actor.isModerator) return { ok: false, reason: "Ehhez moderátori jogosultság kell." };
      if (q.status !== "pending_review") return { ok: false, reason: "Csak ellenőrzésre váró kérdés utasítható el." };
      return { ok: true, to: "rejected" };
    case "archive":
      if (!actor.isModerator) return { ok: false, reason: "Ehhez moderátori jogosultság kell." };
      if (q.status === "archived") return { ok: false, reason: "A kérdés már archivált." };
      return { ok: true, to: "archived" };
    case "restore":
      if (!actor.isAdmin) return { ok: false, reason: "Archivált kérdést csak admin állíthat vissza." };
      if (q.status !== "archived") return { ok: false, reason: "Csak archivált kérdés állítható vissza." };
      return { ok: true, to: "pending_review" };
  }
}

/** Jóváhagyási ellenőrzőlista (Master Spec 5.2) – a moderátornak minden pontot meg kell erősítenie. */
export const APPROVAL_CHECKLIST = [
  { key: "verified", label: "A helyes válasz ellenőrzött" },
  { key: "unambiguous", label: "A kérdés egyértelmű" },
  { key: "educational", label: "A magyarázat oktatási értéket ad" },
  { key: "sources", label: "A források megfelelőek" },
  { key: "media", label: "A kép/helyszín felhasználása jogszerű (vagy nincs média)" },
  { key: "duplicate", label: "Nincs ismert duplikáció" },
  { key: "tags", label: "A nehézség és a címkék indokoltak" }
] as const;
