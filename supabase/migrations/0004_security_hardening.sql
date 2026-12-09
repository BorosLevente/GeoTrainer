-- GeoGuessr Trainer – 0004: biztonsági megerősítés (RLS-javítások)
-- Újrafuttatható (idempotens): drop ... if exists + create, revoke/grant ismételhető.
-- A 0001–0003 migrationöket NEM módosítja; fölülírja azok szabályait.
--
-- Javított hibák:
--  1. profiles_update_own önmagára hivatkozó (rekurzív RLS) with check-je megszűnik.
--  2. A szerep (role) módosítását oszlopszintű jog + trigger tiltja klienstől.
--  3. Az admin NEM kap írási/olvasási jogot más felhasználók gyakorlási adataihoz.
--  4. anon szerepkör semmit nem érhet el a public sémában.
--  5. attempts csak lezáratlan, saját munkamenetbe szúrható be; nem módosítható/törölhető.

------------------------------------------------------------------------
-- 1. Táblaszintű jogok (a Supabase alapból mindent ad anon/authenticated-nek)
------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

revoke all on public.profiles, public.countries, public.categories, public.clues,
  public.clue_images, public.questions, public.question_countries, public.question_options,
  public.practice_sessions, public.attempts, public.favorites from authenticated;

grant select on public.profiles to authenticated;
-- Felhasználó kizárólag a megjelenített nevét módosíthatja (a role, id oszlopra nincs UPDATE joga):
grant update (display_name) on public.profiles to authenticated;

grant select, insert, update, delete on
  public.countries, public.categories, public.clues, public.clue_images,
  public.questions, public.question_countries, public.question_options to authenticated;
-- (az írást az RLS adminra korlátozza, lásd lent)

grant select, insert on public.practice_sessions to authenticated;
grant update (finished_at) on public.practice_sessions to authenticated;
grant select, insert on public.attempts to authenticated;
grant select, insert, delete on public.favorites to authenticated;

------------------------------------------------------------------------
-- 2. profiles szabályok (nincs önhivatkozó allekérdezés)
------------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_admin_all on public.profiles;
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_select_admin on public.profiles;

create policy profiles_select_own on public.profiles for select to authenticated
  using (id = auth.uid());
-- Az admin a profilokat olvashatja (pl. későbbi felhasználólista), de nem módosíthatja a klienstől.
create policy profiles_select_admin on public.profiles for select to authenticated
  using (public.is_admin());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Védelem mélységben: a role/id módosítását trigger is tiltja, ha nem DB-adminisztrátor (SQL Editor/postgres) végzi.
create or replace function public.protect_profile_columns() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if new.id is distinct from old.id then
    raise exception '[geo] A profil azonosítója nem módosítható.' using errcode = '42501';
  end if;
  if new.role is distinct from old.role and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception '[geo] A szerepkör kliensről nem módosítható.' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists t_profiles_protect on public.profiles;
create trigger t_profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_columns();

------------------------------------------------------------------------
-- 3. Tartalmi táblák: bejelentkezve olvasható, írás csak adminnak (to authenticated)
------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['countries','categories','clues','clue_images','questions','question_countries','question_options']
  loop
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('drop policy if exists %I on public.%I', t || '_admin_write', t);
    execute format('create policy %I on public.%I for select to authenticated using (true)', t || '_read', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_admin_write', t);
  end loop;
end $$;

------------------------------------------------------------------------
-- 4. Felhasználói adatok: szigorúan saját sorok, admin sem látja őket
------------------------------------------------------------------------
drop policy if exists sessions_own on public.practice_sessions;
drop policy if exists sessions_select_own on public.practice_sessions;
drop policy if exists sessions_insert_own on public.practice_sessions;
drop policy if exists sessions_update_own on public.practice_sessions;
create policy sessions_select_own on public.practice_sessions for select to authenticated using (user_id = auth.uid());
create policy sessions_insert_own on public.practice_sessions for insert to authenticated with check (user_id = auth.uid());
create policy sessions_update_own on public.practice_sessions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists attempts_own_select on public.attempts;
drop policy if exists attempts_own_insert on public.attempts;
create policy attempts_own_select on public.attempts for select to authenticated using (user_id = auth.uid());
-- Csak a saját, még le nem zárt munkamenetbe lehet választ menteni (zárt munkamenet statisztikája nem torzítható utólag).
create policy attempts_own_insert on public.attempts for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.practice_sessions s
                where s.id = session_id and s.user_id = auth.uid() and s.finished_at is null)
  );
-- UPDATE/DELETE policy nincs → a mentett válaszok nem módosíthatók/törölhetők klienstől.

drop policy if exists favorites_own on public.favorites;
drop policy if exists favorites_select_own on public.favorites;
drop policy if exists favorites_insert_own on public.favorites;
drop policy if exists favorites_delete_own on public.favorites;
create policy favorites_select_own on public.favorites for select to authenticated using (user_id = auth.uid());
create policy favorites_insert_own on public.favorites for insert to authenticated with check (user_id = auth.uid());
create policy favorites_delete_own on public.favorites for delete to authenticated using (user_id = auth.uid());

------------------------------------------------------------------------
-- 5. Adatintegritás: hamis statisztika ellen
------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'attempts_time_ms_max') then
    -- NOT VALID: a meglévő sorokat nem vizsgálja, az újakat igen.
    alter table public.attempts add constraint attempts_time_ms_max check (time_ms <= 3600000) not valid;
  end if;
end $$;
