-- GeoTrainer – 0007: a Master Specification v1.0 adatmodellje.
-- Előfeltétel: 0001–0006. Újrafuttatható (if not exists / drop ... if exists).
-- A korábbi migrationöket NEM módosítja.
--
-- Architektúra-döntés (docs/ARCHITECTURE.md, ADR-1): az alkalmazás a Next.js szerverén keresztül
-- éri el az adatbázist (BFF). A helyes válaszokat tartalmazó táblákat (questions, question_options,
-- question_countries) a böngésző közvetlenül NEM olvashatja; a válaszellenőrzés szerveroldalon történik.
-- Az RLS minden táblán be van kapcsolva, így a közvetlen (anon kulcsos, felhasználói JWT-s) PostgREST-hozzáférés
-- is csak a saját sorokra / nyilvános tartalomra terjed ki.

------------------------------------------------------------------------
-- 1. Típusok
------------------------------------------------------------------------
do $$ begin create type public.question_status as enum ('draft', 'pending_review', 'approved', 'rejected', 'archived');
exception when duplicate_object then null; end $$;
-- Az admin szerep továbbra is a profiles.role-ban van (csak SQL-ből adható). Ezek a kiegészítő szerepek:
do $$ begin create type public.app_role as enum ('moderator', 'teacher');
exception when duplicate_object then null; end $$;

------------------------------------------------------------------------
-- 2. Profilok, szerepek, beállítások
------------------------------------------------------------------------
alter table public.profiles add column if not exists settings jsonb not null default '{}';
alter table public.profiles add column if not exists is_guest boolean not null default false;

-- Vendég (anonim) felhasználónál nincs e-mail: a megjelenített név nem lehet null.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, is_guest)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Vendég'),
    coalesce((to_jsonb(new)->>'is_anonymous')::boolean, false)
  )
  on conflict (id) do nothing;
  return new;
end $$;

create table if not exists public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create or replace function public.has_role(r text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
      or exists (select 1 from public.user_roles where user_id = auth.uid() and role::text = r);
$$;

create or replace function public.is_moderator() returns boolean
language sql stable security definer set search_path = public as $$ select public.has_role('moderator') $$;

------------------------------------------------------------------------
-- 3. Földrajz: országok bővítése, régiók, lefedettség, összehasonlítások
------------------------------------------------------------------------
alter table public.countries add column if not exists coverage_status text not null default 'unknown';
alter table public.countries add column if not exists rollout_phase smallint not null default 1;
do $$ begin
  alter table public.countries add constraint countries_coverage_status_chk check (coverage_status in ('unknown', 'official', 'partial', 'none'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.countries add constraint countries_rollout_phase_chk check (rollout_phase between 1 and 5);
exception when duplicate_object then null; end $$;

create table if not exists public.regions (
  id uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries(id) on delete cascade,
  code text,
  name_hu text not null,
  name_en text not null,
  kind text not null default 'region',
  source_url text,
  license text,
  created_at timestamptz not null default now(),
  unique (country_id, name_en)
);
create index if not exists regions_country_idx on public.regions(country_id);

create table if not exists public.coverage_records (
  id uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries(id) on delete cascade,
  status text not null check (status in ('unknown', 'official', 'partial', 'none')),
  method text not null default 'manual',
  notes text,
  source_url text,
  checked_by uuid references public.profiles(id) on delete set null,
  checked_at timestamptz not null default now()
);
create index if not exists coverage_records_country_idx on public.coverage_records(country_id, checked_at desc);

create table if not exists public.country_comparisons (
  id uuid primary key default gen_random_uuid(),
  country_a_id uuid not null references public.countries(id) on delete cascade,
  country_b_id uuid not null references public.countries(id) on delete cascade,
  title text not null,
  summary text not null default '',
  differences jsonb not null default '[]',
  source_url text,
  license text,
  created_at timestamptz not null default now(),
  check (country_a_id <> country_b_id)
);
create unique index if not exists country_comparisons_pair_idx
  on public.country_comparisons (least(country_a_id, country_b_id), greatest(country_a_id, country_b_id));

------------------------------------------------------------------------
-- 4. Kérdésbank: státusz, verzió, források, Street View, szerzőség
------------------------------------------------------------------------
alter table public.questions add column if not exists status public.question_status not null default 'approved';
alter table public.questions alter column status set default 'draft';
alter table public.questions add column if not exists version integer not null default 1;
alter table public.questions add column if not exists region_id uuid references public.regions(id) on delete set null;
alter table public.questions add column if not exists tags text[] not null default '{}';
alter table public.questions add column if not exists certainty text not null default 'fact';
alter table public.questions add column if not exists sources jsonb not null default '[]';
alter table public.questions add column if not exists streetview jsonb;
alter table public.questions add column if not exists location_key text;
alter table public.questions add column if not exists media_license text;
alter table public.questions add column if not exists submitted_by uuid references public.profiles(id) on delete set null;
alter table public.questions add column if not exists reviewed_by uuid references public.profiles(id) on delete set null;
alter table public.questions add column if not exists reviewed_at timestamptz;
alter table public.questions add column if not exists review_note text;
alter table public.questions add column if not exists license_grant boolean not null default false;
do $$ begin
  alter table public.questions add constraint questions_certainty_chk check (certainty in ('fact', 'indicator'));
exception when duplicate_object then null; end $$;
create index if not exists questions_status_idx on public.questions(status);
create index if not exists questions_region_idx on public.questions(region_id);
create index if not exists questions_submitted_by_idx on public.questions(submitted_by);

alter table public.question_options add column if not exists explanation text;

------------------------------------------------------------------------
-- 5. Gyakorlás: módok, körterv, válaszok bővítése, tanulási előrehaladás
------------------------------------------------------------------------
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  invite_code text not null unique,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists classes_teacher_idx on public.classes(teacher_id);

create table if not exists public.class_members (
  class_id uuid not null references public.classes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);
create index if not exists class_members_user_idx on public.class_members(user_id);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  settings jsonb not null default '{}',
  due_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists assignments_class_idx on public.assignments(class_id);

alter table public.practice_sessions drop constraint if exists practice_sessions_mode_check;
do $$ begin
  alter table public.practice_sessions add constraint practice_sessions_mode_chk check (mode in (
    'single', 'compare', 'random',                                     -- Phase 1 (megőrzött)
    'image', 'clue', 'mistakes', 'lightning', 'free_text', 'region', 'map', -- Master Spec 4. pont
    'daily', 'assignment'));
exception when duplicate_object then null; end $$;
alter table public.practice_sessions add column if not exists items jsonb not null default '[]';
alter table public.practice_sessions add column if not exists selection_log jsonb not null default '[]';
alter table public.practice_sessions add column if not exists time_limit_s integer;
alter table public.practice_sessions add column if not exists assignment_id uuid references public.assignments(id) on delete set null;
create index if not exists practice_sessions_assignment_idx on public.practice_sessions(assignment_id);

alter table public.attempts add column if not exists confidence smallint;
alter table public.attempts add column if not exists chosen_region_id uuid references public.regions(id) on delete set null;
alter table public.attempts add column if not exists mode text;
alter table public.attempts add column if not exists presentation text;
alter table public.attempts add column if not exists timed_out boolean not null default false;
do $$ begin
  alter table public.attempts add constraint attempts_confidence_chk check (confidence is null or confidence between 1 and 3);
exception when duplicate_object then null; end $$;

create table if not exists public.user_question_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  box smallint not null default 0 check (box between 0 and 6),
  due_at timestamptz,
  seen_count integer not null default 0,
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  lucky_count integer not null default 0,
  last_seen_at timestamptz,
  last_result boolean,
  primary key (user_id, question_id)
);
create index if not exists uqp_due_idx on public.user_question_progress(user_id, due_at);

------------------------------------------------------------------------
-- 6. Moderáció, jelentések, auditnapló, alkalmazásbeállítások, jelvények
------------------------------------------------------------------------
create table if not exists public.question_reports (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text not null check (reason in ('incorrect', 'ambiguous', 'license', 'duplicate', 'abuse', 'other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists question_reports_status_idx on public.question_reports(status, created_at desc);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on public.audit_logs(created_at desc);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.app_settings (key, value) values
  ('gamification_enabled', 'true'), ('leaderboard_enabled', 'false'),
  ('community_submissions_enabled', 'true'), ('ai_assistant_enabled', 'true')
on conflict (key) do nothing;

create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_key text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, achievement_key)
);

------------------------------------------------------------------------
-- 7. Kategóriák a Master Spec 5.1 alapján (a meglévők megmaradnak)
------------------------------------------------------------------------
insert into public.categories (slug, name_hu, description) values
 ('road-surface', 'Útburkolat és útminőség', 'Aszfalt, útszél, útminőség'),
 ('utility-poles', 'Villanyoszlopok és közmű', 'Oszloptípusok, vezetékek, közmű-infrastruktúra'),
 ('terrain-climate', 'Domborzat és éghajlat', 'Tájkép, domborzat, éghajlati jellegzetességek'),
 ('regional', 'Regionális sajátosságok', 'Országon belüli, régióra jellemző jegyek'),
 ('contact-info', 'Telefonszámok és webcímek', 'Hívószámok és internetes országkódok feliratokon')
on conflict (slug) do nothing;

------------------------------------------------------------------------
-- 8. Jogosultságok (közvetlen kliens-hozzáférés). A szerver a service_role kulccsal ír.
------------------------------------------------------------------------
-- A helyes válaszokat tartalmazó táblák közvetlenül nem olvashatók (Master Spec 17: a helyes válasz védelme).
revoke all on public.questions, public.question_options, public.question_countries from authenticated;
-- A válaszok és munkamenetek közvetlen beszúrása tilos (különben a klienstől küldött is_correct hamisítható lenne);
-- csak a szerver menti őket, a válasz szerveroldali ellenőrzése után.
revoke insert, update, delete on public.attempts, public.practice_sessions from authenticated;
grant select on public.attempts, public.practice_sessions to authenticated;

do $$
declare t text;
begin
  foreach t in array array['user_roles','regions','coverage_records','country_comparisons','user_question_progress',
                           'question_reports','audit_logs','app_settings','user_achievements','classes','class_members','assignments']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

drop policy if exists user_roles_select on public.user_roles;
create policy user_roles_select on public.user_roles for select to authenticated using (user_id = auth.uid() or public.is_admin());

do $$
declare t text;
begin
  foreach t in array array['regions','coverage_records','country_comparisons','app_settings']
  loop
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (true)', t || '_read', t);
  end loop;
end $$;

drop policy if exists uqp_select_own on public.user_question_progress;
create policy uqp_select_own on public.user_question_progress for select to authenticated using (user_id = auth.uid());

drop policy if exists reports_select on public.question_reports;
create policy reports_select on public.question_reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_moderator());

drop policy if exists audit_select_admin on public.audit_logs;
create policy audit_select_admin on public.audit_logs for select to authenticated using (public.is_admin());

drop policy if exists achievements_select_own on public.user_achievements;
create policy achievements_select_own on public.user_achievements for select to authenticated using (user_id = auth.uid());

-- Osztályok: a tanár a sajátjait, a diák azokat, amelyeknek tagja.
create or replace function public.is_class_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.class_members where class_id = c and user_id = auth.uid());
$$;
create or replace function public.is_class_teacher(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.classes where id = c and teacher_id = auth.uid());
$$;

drop policy if exists classes_select on public.classes;
create policy classes_select on public.classes for select to authenticated
  using (teacher_id = auth.uid() or public.is_class_member(id));
drop policy if exists class_members_select on public.class_members;
create policy class_members_select on public.class_members for select to authenticated
  using (user_id = auth.uid() or public.is_class_teacher(class_id));
drop policy if exists assignments_select on public.assignments;
create policy assignments_select on public.assignments for select to authenticated
  using (public.is_class_teacher(class_id) or public.is_class_member(class_id));

revoke all on function public.has_role(text), public.is_moderator(), public.is_class_member(uuid), public.is_class_teacher(uuid) from public, anon;
grant execute on function public.has_role(text), public.is_moderator(), public.is_class_member(uuid), public.is_class_teacher(uuid) to authenticated;
