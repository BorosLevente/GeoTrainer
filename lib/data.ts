import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import type { Attempt, Category, Country, Question } from "@/types";

export async function loadCatalog() {
  const sb = createClient();
  const [c, k] = await Promise.all([
    sb.from("countries").select("*").order("name_hu"),
    sb.from("categories").select("*").order("name_hu")
  ]);
  const err = c.error ?? k.error;
  return { countries: (c.data ?? []) as Country[], categories: (k.data ?? []) as Category[], error: err ? friendlyError(err, "Az adatok betöltése") : null };
}

export async function loadQuestions(): Promise<{ questions: Question[]; error: string | null }> {
  const { data, error } = await createClient().from("questions").select("*, question_countries(country_id), question_options(*)");
  if (error) return { questions: [], error: friendlyError(error, "A kérdések betöltése") };
  return {
    error: null,
    questions: (data ?? []).map((q: any) => ({
      ...q, accepted_answers: q.accepted_answers ?? [],
      countryIds: (q.question_countries ?? []).map((x: any) => x.country_id),
      options: [...(q.question_options ?? [])].sort((a: any, b: any) => a.position - b.position)
    }))
  };
}

/** Csak a bejelentkezett felhasználó saját, ténylegesen elmentett válaszai (RLS). Legfeljebb a legutóbbi 5000. */
export async function loadAttempts(): Promise<{ attempts: Attempt[]; error: string | null }> {
  const { data, error } = await createClient().from("attempts")
    .select("session_id, question_id, expected_country_id, chosen_country_id, is_correct, time_ms, created_at, questions(category_id, question_countries(country_id))")
    .order("created_at", { ascending: false }).limit(5000);
  if (error) return { attempts: [], error: friendlyError(error, "A statisztikák betöltése") };
  return {
    error: null,
    attempts: (data ?? []).map((a: any) => ({
      session_id: a.session_id, question_id: a.question_id, expected_country_id: a.expected_country_id, chosen_country_id: a.chosen_country_id,
      is_correct: a.is_correct, time_ms: a.time_ms, created_at: a.created_at,
      category_id: a.questions?.category_id ?? null,
      question_country_ids: (a.questions?.question_countries ?? []).map((x: any) => x.country_id)
    }))
  };
}
