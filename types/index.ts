export type Role = "user" | "admin";
export type QuestionType = "image" | "multiple_choice" | "true_false" | "text";
export type Mode = "single" | "compare" | "random";

export interface Country { id: string; iso2: string; name_hu: string; name_en: string; continent: string; source_url?: string | null; license?: string | null }
export interface Category { id: string; slug: string; name_hu: string; description?: string | null }
export interface Option { id: string; label: string; is_correct: boolean; position: number }
export interface Question {
  id: string; category_id: string | null; type: QuestionType; prompt: string; image_url: string | null;
  correct_text: string | null; accepted_answers: string[]; explanation: string; difficulty: number;
  image_alt?: string | null; image_attribution?: string | null;
  countryIds: string[]; options: Option[];
}
export interface Attempt {
  question_id: string; expected_country_id: string | null; chosen_country_id: string | null;
  category_id: string | null; is_correct: boolean; time_ms: number; created_at: string;
  /** A kérdéshez JELENLEG kapcsolt országok (join). Ha megvan, ez dönti el az országhoz sorolást. */
  question_country_ids?: string[];
  session_id?: string;
}
export interface PracticeSettings { mode: Mode; countryIds: string[]; categoryIds: string[]; difficulty: number | null; count: number; types: QuestionType[] }
