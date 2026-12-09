import { randomUUID } from "crypto";
import type { TableName } from "@/types/domain";

/**
 * A Postgres-séma (supabase/migrations) kulcsainak, egyedi megszorításainak, alapértékeinek és
 * idegen kulcsainak tükre a memóriabeli/demo tárolóhoz. Ha a séma változik, ezt is frissíteni kell
 * (a tests/store-parity.test.ts PGlite-tal ellenőrzi az eltéréseket).
 */
export interface TableSpec {
  key: string[];
  unique?: string[][];
  defaults: () => Record<string, unknown>;
}

const now = () => new Date().toISOString();
const id = () => ({ id: randomUUID() });

export const TABLES: Record<TableName, TableSpec> = {
  profiles: { key: ["id"], defaults: () => ({ display_name: "", role: "user", settings: {}, is_guest: false, created_at: now(), updated_at: now() }) },
  user_roles: { key: ["user_id", "role"], defaults: () => ({ granted_by: null, created_at: now() }) },
  countries: { key: ["id"], unique: [["iso2"]], defaults: () => ({ ...id(), source_url: null, license: null, coverage_status: "unknown", rollout_phase: 1, created_at: now(), updated_at: now() }) },
  regions: { key: ["id"], unique: [["country_id", "name_en"]], defaults: () => ({ ...id(), code: null, kind: "region", source_url: null, license: null, created_at: now() }) },
  coverage_records: { key: ["id"], defaults: () => ({ ...id(), method: "manual", notes: null, source_url: null, checked_by: null, checked_at: now() }) },
  country_comparisons: { key: ["id"], defaults: () => ({ ...id(), summary: "", differences: [], source_url: null, license: null, created_at: now() }) },
  categories: { key: ["id"], unique: [["slug"]], defaults: () => ({ ...id(), description: null, created_at: now() }) },
  clues: { key: ["id"], defaults: () => ({ ...id(), country_id: null, category_id: null, description: "", tips: null, difficulty: 1, source_url: null, license: null, created_at: now(), updated_at: now() }) },
  clue_images: { key: ["id"], defaults: () => ({ ...id(), alt_text: "", attribution: null, source_url: null, license: null, created_at: now() }) },
  questions: {
    key: ["id"],
    defaults: () => ({
      ...id(), category_id: null, image_url: null, image_alt: "", image_attribution: null, correct_text: null, accepted_answers: [],
      explanation: "", difficulty: 1, source_url: null, license: null, status: "draft", version: 1, region_id: null, tags: [],
      certainty: "fact", sources: [], streetview: null, location_key: null, media_license: null, submitted_by: null, reviewed_by: null,
      reviewed_at: null, review_note: null, license_grant: false, created_at: now(), updated_at: now()
    })
  },
  question_countries: { key: ["question_id", "country_id"], defaults: () => ({}) },
  question_options: { key: ["id"], defaults: () => ({ ...id(), is_correct: false, position: 0, explanation: null }) },
  practice_sessions: { key: ["id"], defaults: () => ({ ...id(), settings: {}, started_at: now(), finished_at: null, items: [], selection_log: [], time_limit_s: null, assignment_id: null }) },
  attempts: {
    key: ["id"], unique: [["session_id", "question_id"]],
    defaults: () => ({ ...id(), expected_country_id: null, chosen_country_id: null, chosen_region_id: null, answer_text: null, confidence: null, mode: null, presentation: null, timed_out: false, created_at: now() })
  },
  user_question_progress: { key: ["user_id", "question_id"], defaults: () => ({ box: 0, due_at: null, seen_count: 0, correct_count: 0, wrong_count: 0, lucky_count: 0, last_seen_at: null, last_result: null }) },
  favorites: { key: ["user_id", "clue_id"], defaults: () => ({ created_at: now() }) },
  question_reports: { key: ["id"], defaults: () => ({ ...id(), reporter_id: null, details: "", status: "open", resolved_by: null, resolved_at: null, created_at: now() }) },
  audit_logs: { key: ["id"], defaults: () => ({ ...id(), actor_id: null, entity_id: null, details: {}, created_at: now() }) },
  app_settings: { key: ["key"], defaults: () => ({ updated_by: null, updated_at: now() }) },
  classes: { key: ["id"], unique: [["invite_code"]], defaults: () => ({ ...id(), is_archived: false, created_at: now() }) },
  class_members: { key: ["class_id", "user_id"], defaults: () => ({ joined_at: now() }) },
  assignments: { key: ["id"], defaults: () => ({ ...id(), settings: {}, due_at: null, created_by: null, created_at: now() }) },
  user_achievements: { key: ["user_id", "achievement_key"], defaults: () => ({ earned_at: now() }) },
  demo_accounts: { key: ["id"], unique: [["email"]], defaults: () => ({ created_at: now() }) },
  demo_sessions: { key: ["token_hash"], defaults: () => ({ created_at: now() }) }
};

export type FkAction = "cascade" | "set null";
export interface ForeignKey { child: TableName; col: string; parent: TableName; parentCol: string; action: FkAction }

const fk = (child: TableName, col: string, parent: TableName, action: FkAction, parentCol = "id"): ForeignKey => ({ child, col, parent, parentCol, action });

/** Idegen kulcsok (a migrationök ON DELETE szabályai szerint). */
export const FOREIGN_KEYS: ForeignKey[] = [
  fk("profiles", "id", "demo_accounts", "cascade"),
  fk("demo_sessions", "user_id", "profiles", "cascade"),
  fk("user_roles", "user_id", "profiles", "cascade"), fk("user_roles", "granted_by", "profiles", "set null"),
  fk("practice_sessions", "user_id", "profiles", "cascade"), fk("attempts", "user_id", "profiles", "cascade"),
  fk("favorites", "user_id", "profiles", "cascade"), fk("user_question_progress", "user_id", "profiles", "cascade"),
  fk("question_reports", "reporter_id", "profiles", "set null"), fk("question_reports", "resolved_by", "profiles", "set null"),
  fk("audit_logs", "actor_id", "profiles", "set null"), fk("app_settings", "updated_by", "profiles", "set null"),
  fk("classes", "teacher_id", "profiles", "cascade"), fk("class_members", "user_id", "profiles", "cascade"),
  fk("assignments", "created_by", "profiles", "set null"), fk("user_achievements", "user_id", "profiles", "cascade"),
  fk("questions", "submitted_by", "profiles", "set null"), fk("questions", "reviewed_by", "profiles", "set null"),
  fk("coverage_records", "checked_by", "profiles", "set null"),
  fk("regions", "country_id", "countries", "cascade"), fk("coverage_records", "country_id", "countries", "cascade"),
  fk("country_comparisons", "country_a_id", "countries", "cascade"), fk("country_comparisons", "country_b_id", "countries", "cascade"),
  fk("clues", "country_id", "countries", "cascade"), fk("question_countries", "country_id", "countries", "cascade"),
  fk("attempts", "expected_country_id", "countries", "set null"), fk("attempts", "chosen_country_id", "countries", "set null"),
  fk("questions", "region_id", "regions", "set null"), fk("attempts", "chosen_region_id", "regions", "set null"),
  fk("clues", "category_id", "categories", "set null"), fk("questions", "category_id", "categories", "set null"),
  fk("clue_images", "clue_id", "clues", "cascade"), fk("favorites", "clue_id", "clues", "cascade"),
  fk("question_countries", "question_id", "questions", "cascade"), fk("question_options", "question_id", "questions", "cascade"),
  fk("attempts", "question_id", "questions", "cascade"), fk("user_question_progress", "question_id", "questions", "cascade"),
  fk("question_reports", "question_id", "questions", "cascade"),
  fk("attempts", "session_id", "practice_sessions", "cascade"),
  fk("class_members", "class_id", "classes", "cascade"), fk("assignments", "class_id", "classes", "cascade"),
  fk("practice_sessions", "assignment_id", "assignments", "set null")
];
