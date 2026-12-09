-- Row Level Security
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;
alter table public.countries enable row level security;
alter table public.categories enable row level security;
alter table public.clues enable row level security;
alter table public.clue_images enable row level security;
alter table public.questions enable row level security;
alter table public.question_countries enable row level security;
alter table public.question_options enable row level security;
alter table public.practice_sessions enable row level security;
alter table public.attempts enable row level security;
alter table public.favorites enable row level security;

-- profiles: mindenki a sajátját látja; admin mindent. Szerepet csak admin módosíthat.
create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select p.role from public.profiles p where p.id = auth.uid()));
create policy profiles_admin_all on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- tartalmi táblák: bejelentkezve olvasható, írás csak adminnak
do $$
declare t text;
begin
  foreach t in array array['countries','categories','clues','clue_images','questions','question_countries','question_options']
  loop
    execute format('create policy %I on public.%I for select using (auth.uid() is not null)', t||'_read', t);
    execute format('create policy %I on public.%I for all using (public.is_admin()) with check (public.is_admin())', t||'_admin_write', t);
  end loop;
end $$;

-- felhasználói adatok: szigorúan saját sorok
create policy sessions_own on public.practice_sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy attempts_own_select on public.attempts for select using (user_id = auth.uid());
create policy attempts_own_insert on public.attempts for insert
  with check (user_id = auth.uid() and exists (select 1 from public.practice_sessions s where s.id = session_id and s.user_id = auth.uid()));
create policy favorites_own on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- A tanár és a diák adatai így teljesen elkülönülnek; admin sem kap automatikusan hozzáférést az attempts-hez.
