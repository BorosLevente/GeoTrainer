/**
 * Adatbázis-sorok típusai. A mezőnevek 1:1-ben megegyeznek a supabase/migrations sémájával,
 * mert a demo (helyi JSON) és a Supabase tároló ugyanazt a táblamodellt használja.
 */

export type QuestionType = "image" | "multiple_choice" | "true_false" | "text" | "country" | "region";
export type QuestionStatus = "draft" | "pending_review" | "approved" | "rejected" | "archived";
export type Certainty = "fact" | "indicator";
export type ProfileRole = "user" | "admin";
export type AppRole = "moderator" | "teacher";
export type CoverageStatus = "unknown" | "official" | "partial" | "none";

export const PRACTICE_MODES = ["image", "compare", "clue", "mistakes", "lightning", "free_text", "region", "map"] as const;
export type PracticeMode = (typeof PRACTICE_MODES)[number];
export type SessionMode = PracticeMode | "single" | "random" | "daily" | "assignment";

/** Hogyan jelenik meg egy kérdés a körben (ugyanaz az országkérdés lehet feleletválasztós, szabad válaszos vagy térképes). */
export type Presentation = "options" | "free_text" | "map" | "true_false" | "text";

export interface ProfileRow {
  id: string; display_name: string; role: ProfileRole; settings: UserSettings; is_guest: boolean;
  created_at: string; updated_at: string;
}
export interface UserSettings {
  locale?: "hu" | "en";
  confidenceEnabled?: boolean;
  feedbackMode?: "immediate" | "end";
  gamificationEnabled?: boolean;
  leaderboardOptIn?: boolean;
}
export interface UserRoleRow { user_id: string; role: AppRole; granted_by: string | null; created_at: string }

export interface CountryRow {
  id: string; iso2: string; name_hu: string; name_en: string; continent: string;
  source_url: string | null; license: string | null; coverage_status: CoverageStatus; rollout_phase: number;
  created_at: string; updated_at: string;
}
export interface RegionRow {
  id: string; country_id: string; code: string | null; name_hu: string; name_en: string; kind: string;
  source_url: string | null; license: string | null; created_at: string;
}
export interface CoverageRecordRow {
  id: string; country_id: string; status: CoverageStatus; method: string; notes: string | null; source_url: string | null;
  checked_by: string | null; checked_at: string;
}
export interface ComparisonDifference { topic: string; a: string; b: string }
export interface CountryComparisonRow {
  id: string; country_a_id: string; country_b_id: string; title: string; summary: string;
  differences: ComparisonDifference[]; source_url: string | null; license: string | null; created_at: string;
}
export interface CategoryRow { id: string; slug: string; name_hu: string; description: string | null; created_at: string }
export interface ClueRow {
  id: string; country_id: string | null; category_id: string | null; title: string; description: string; tips: string | null;
  difficulty: number; source_url: string | null; license: string | null; created_at: string; updated_at: string;
}
export interface ClueImageRow {
  id: string; clue_id: string; url: string; alt_text: string; attribution: string | null; source_url: string | null; license: string | null; created_at: string;
}

export interface SourceRef { url: string; title?: string }
export interface StreetViewLocation { lat: number; lng: number; heading?: number; pitch?: number; fov?: number; pano_id?: string }

export interface QuestionRow {
  id: string; category_id: string | null; type: QuestionType; prompt: string;
  image_url: string | null; image_alt: string; image_attribution: string | null;
  correct_text: string | null; accepted_answers: string[]; explanation: string; difficulty: number;
  source_url: string | null; license: string | null;
  status: QuestionStatus; version: number; region_id: string | null; tags: string[]; certainty: Certainty;
  sources: SourceRef[]; streetview: StreetViewLocation | null; location_key: string | null; media_license: string | null;
  submitted_by: string | null; reviewed_by: string | null; reviewed_at: string | null; review_note: string | null; license_grant: boolean;
  created_at: string; updated_at: string;
}
export interface QuestionCountryRow { question_id: string; country_id: string }
export interface QuestionOptionRow { id: string; question_id: string; label: string; is_correct: boolean; position: number; explanation: string | null }

/** Egy kör egy eleme: melyik kérdés, hogyan jelenik meg, és (ország/régió-kérdésnél) mely válaszlehetőségekkel. */
export interface RoundItem {
  question_id: string;
  presentation: Presentation;
  /** Ország-/régiókérdésnél a felkínált lehetőségek azonosítói (a helyes is köztük, sorrend rögzítve). */
  choice_ids?: string[];
  /** A kiválasztás indoklása (naplózás, Master Spec 6.1). */
  reasons: string[];
  due_review?: boolean;
}
export interface PracticeSessionRow {
  id: string; user_id: string; mode: SessionMode; settings: PracticeSettings; started_at: string; finished_at: string | null;
  items: RoundItem[]; selection_log: SelectionLogEntry[]; time_limit_s: number | null; assignment_id: string | null;
}
export interface SelectionLogEntry { question_id: string; score: number; reasons: string[] }

export interface PracticeSettings {
  mode: SessionMode;
  countryIds: string[];
  continent?: string | null;
  regionCountryId?: string | null;
  categoryIds: string[];
  difficulty: number | null;
  count: number;
  /** Másodperc/kérdés (villámkérdés vagy egyéni időkorlát). */
  timeLimitS?: number | null;
  hints?: boolean;
  feedback?: "immediate" | "end";
  confidence?: boolean;
}

export interface AttemptRow {
  id: string; session_id: string; user_id: string; question_id: string;
  expected_country_id: string | null; chosen_country_id: string | null; chosen_region_id: string | null;
  answer_text: string | null; is_correct: boolean; time_ms: number; confidence: number | null;
  mode: string | null; presentation: Presentation | null; timed_out: boolean; created_at: string;
}
export interface ProgressRow {
  user_id: string; question_id: string; box: number; due_at: string | null; seen_count: number; correct_count: number;
  wrong_count: number; lucky_count: number; last_seen_at: string | null; last_result: boolean | null;
}
export interface FavoriteRow { user_id: string; clue_id: string; created_at: string }
export type ReportReason = "incorrect" | "ambiguous" | "license" | "duplicate" | "abuse" | "other";
export interface QuestionReportRow {
  id: string; question_id: string; reporter_id: string | null; reason: ReportReason; details: string;
  status: "open" | "resolved" | "dismissed"; resolved_by: string | null; resolved_at: string | null; created_at: string;
}
export interface AuditLogRow { id: string; actor_id: string | null; action: string; entity: string; entity_id: string | null; details: Record<string, unknown>; created_at: string }
export interface AppSettingRow { key: string; value: unknown; updated_by: string | null; updated_at: string }
export interface ClassRow { id: string; teacher_id: string; name: string; invite_code: string; is_archived: boolean; created_at: string }
export interface ClassMemberRow { class_id: string; user_id: string; joined_at: string }
export interface AssignmentRow {
  id: string; class_id: string; title: string; settings: PracticeSettings; due_at: string | null; created_by: string | null; created_at: string;
}
export interface UserAchievementRow { user_id: string; achievement_key: string; earned_at: string }

/** Csak a helyi demo módban létező táblák (Supabase módban a Supabase Auth kezeli). */
export interface DemoAccountRow { id: string; email: string; password_hash: string; created_at: string }
export interface DemoSessionRow { token_hash: string; user_id: string; expires_at: string; created_at: string }

export interface TableRows {
  profiles: ProfileRow; user_roles: UserRoleRow; countries: CountryRow; regions: RegionRow; coverage_records: CoverageRecordRow;
  country_comparisons: CountryComparisonRow; categories: CategoryRow; clues: ClueRow; clue_images: ClueImageRow;
  questions: QuestionRow; question_countries: QuestionCountryRow; question_options: QuestionOptionRow;
  practice_sessions: PracticeSessionRow; attempts: AttemptRow; user_question_progress: ProgressRow; favorites: FavoriteRow;
  question_reports: QuestionReportRow; audit_logs: AuditLogRow; app_settings: AppSettingRow; classes: ClassRow;
  class_members: ClassMemberRow; assignments: AssignmentRow; user_achievements: UserAchievementRow;
  demo_accounts: DemoAccountRow; demo_sessions: DemoSessionRow;
}
export type TableName = keyof TableRows;
