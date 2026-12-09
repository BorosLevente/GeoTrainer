import "server-only";
import type { EditorQuestion } from "@/components/content/QuestionEditor";
import type { FullQuestion } from "./catalog";

export function toEditorQuestion(q: FullQuestion): EditorQuestion {
  return {
    id: q.id, type: q.type, prompt: q.prompt, category_id: q.category_id ?? "", difficulty: q.difficulty, certainty: q.certainty, country_ids: q.countryIds,
    region_id: q.region_id, options: q.options.map((o) => ({ label: o.label, is_correct: o.is_correct, explanation: o.explanation })), correct_text: q.correct_text,
    accepted_answers: q.accepted_answers, explanation: q.explanation, sources: q.sources?.length ? q.sources : q.source_url ? [{ url: q.source_url }] : [{ url: "" }],
    image_url: q.image_url, image_alt: q.image_alt, media_license: q.media_license, streetview: q.streetview, tags: q.tags, license_grant: q.license_grant, status: q.status
  };
}
