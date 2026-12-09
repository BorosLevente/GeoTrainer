-- GeoGuessr Trainer – alapséma
create extension if not exists "pgcrypto";

create type public.user_role as enum ('user', 'admin');
create type public.question_type as enum ('image', 'multiple_choice', 'true_false', 'text');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role public.user_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.countries (
  id uuid primary key default gen_random_uuid(),
  iso2 char(2) not null unique,
  name_hu text not null,
  name_en text not null,
  continent text not null check (continent in ('Afrika','Antarktisz','Ázsia','Európa','Észak-Amerika','Óceánia','Dél-Amerika')),
  source_url text,
  license text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index countries_continent_idx on public.countries(continent);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_hu text not null,
  description text,
  created_at timestamptz not null default now()
);

create table public.clues (
  id uuid primary key default gen_random_uuid(),
  country_id uuid references public.countries(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  description text not null default '',
  tips text,
  difficulty smallint not null default 1 check (difficulty between 1 and 3),
  source_url text,
  license text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index clues_country_idx on public.clues(country_id);
create index clues_category_idx on public.clues(category_id);

create table public.clue_images (
  id uuid primary key default gen_random_uuid(),
  clue_id uuid not null references public.clues(id) on delete cascade,
  url text not null,
  alt_text text not null default '',
  attribution text,
  source_url text,
  license text,
  created_at timestamptz not null default now()
);
create index clue_images_clue_idx on public.clue_images(clue_id);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  type public.question_type not null,
  prompt text not null,
  image_url text,
  correct_text text,            -- text/true_false: elfogadott válasz ("igaz"/"hamis" is)
  accepted_answers text[] not null default '{}',
  explanation text not null default '',
  difficulty smallint not null default 1 check (difficulty between 1 and 3),
  source_url text,
  license text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index questions_category_idx on public.questions(category_id);
create index questions_type_idx on public.questions(type);

create table public.question_countries (
  question_id uuid not null references public.questions(id) on delete cascade,
  country_id uuid not null references public.countries(id) on delete cascade,
  primary key (question_id, country_id)
);
create index question_countries_country_idx on public.question_countries(country_id);

create table public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  label text not null,
  is_correct boolean not null default false,
  position smallint not null default 0
);
create index question_options_question_idx on public.question_options(question_id);

create table public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null check (mode in ('single','compare','random')),
  settings jsonb not null default '{}',
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index practice_sessions_user_idx on public.practice_sessions(user_id, started_at desc);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.practice_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  expected_country_id uuid references public.countries(id) on delete set null,
  chosen_country_id uuid references public.countries(id) on delete set null, -- összekeverés-elemzéshez
  answer_text text,
  is_correct boolean not null,
  time_ms integer not null check (time_ms >= 0),
  created_at timestamptz not null default now(),
  unique (session_id, question_id)  -- duplikációmentes mentés
);
create index attempts_user_idx on public.attempts(user_id, created_at desc);
create index attempts_question_idx on public.attempts(question_id);

create table public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  clue_id uuid not null references public.clues(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, clue_id)
);

-- updated_at karbantartás
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger t_profiles_u before update on public.profiles for each row execute function public.set_updated_at();
create trigger t_countries_u before update on public.countries for each row execute function public.set_updated_at();
create trigger t_clues_u before update on public.clues for each row execute function public.set_updated_at();
create trigger t_questions_u before update on public.questions for each row execute function public.set_updated_at();

-- Profil automatikus létrehozása regisztrációkor (a szerep MINDIG 'user')
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
