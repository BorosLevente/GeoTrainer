-- GeoGuessr Trainer – 0005: atomi kérdésmentés (RPC), képmezők, Storage bucket
-- Újrafuttatható. Előfeltétel: 0001–0004.

------------------------------------------------------------------------
-- 1. Képmetaadatok a kérdéseken
------------------------------------------------------------------------
alter table public.questions add column if not exists image_alt text not null default '';
alter table public.questions add column if not exists image_attribution text;

------------------------------------------------------------------------
-- 2. admin_save_question: a kérdés + válaszlehetőségek + országok EGY tranzakcióban.
--    Hiba esetén az egész visszagördül (nem maradnak félkész rekordok).
--    A jogosultságot az adatbázis ellenőrzi (is_admin), a kliens nem kerülheti meg.
------------------------------------------------------------------------
create or replace function public.admin_save_question(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := nullif(p->>'id', '')::uuid;
  v_type public.question_type;
  v_prompt text := btrim(coalesce(p->>'prompt', ''));
  v_correct_text text := nullif(btrim(coalesce(p->>'correct_text', '')), '');
  v_image text := nullif(btrim(coalesce(p->>'image_url', '')), '');
  v_options jsonb := coalesce(p->'options', '[]'::jsonb);
  v_countries jsonb := coalesce(p->'country_ids', '[]'::jsonb);
  v_accepted text[];
  v_n_opts int;
  v_n_correct int;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception '[geo] Nincs jogosultságod a művelethez.' using errcode = '42501';
  end if;

  begin
    v_type := (p->>'type')::public.question_type;
  exception when others then
    raise exception '[geo] Érvénytelen kérdéstípus.' using errcode = 'P0001';
  end;

  if v_prompt = '' then raise exception '[geo] A kérdés szövege kötelező.' using errcode = 'P0001'; end if;
  if jsonb_typeof(v_countries) <> 'array' or jsonb_array_length(v_countries) < 1 then
    raise exception '[geo] Legalább egy kapcsolódó ország kötelező.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(v_options) <> 'array' then v_options := '[]'::jsonb; end if;

  select coalesce(array(select btrim(x) from jsonb_array_elements_text(coalesce(p->'accepted_answers', '[]'::jsonb)) x where btrim(x) <> ''), '{}')
    into v_accepted;

  v_n_opts := jsonb_array_length(v_options);
  select count(*) into v_n_correct from jsonb_array_elements(v_options) o where coalesce((o->>'is_correct')::boolean, false);

  if v_type = 'multiple_choice' or (v_type = 'image' and v_n_opts > 0) then
    if v_n_opts < 2 then raise exception '[geo] Legalább két válaszlehetőség kell.' using errcode = 'P0001'; end if;
    if v_n_correct <> 1 then raise exception '[geo] Pontosan egy helyes válaszlehetőség kell.' using errcode = 'P0001'; end if;
    if exists (select 1 from jsonb_array_elements(v_options) o where btrim(coalesce(o->>'label', '')) = '') then
      raise exception '[geo] A válaszlehetőségek nem lehetnek üresek.' using errcode = 'P0001';
    end if;
  end if;
  if v_type = 'image' and v_image is null then
    raise exception '[geo] Képes kérdéshez kép kell.' using errcode = 'P0001';
  end if;
  if v_type = 'image' and v_n_opts = 0 and v_correct_text is null then
    raise exception '[geo] Képes kérdéshez válaszlehetőségek vagy helyes szöveges válasz kell.' using errcode = 'P0001';
  end if;
  if v_type = 'true_false' and (v_correct_text is null or lower(v_correct_text) not in ('igaz', 'hamis')) then
    raise exception '[geo] Az igaz-hamis kérdés helyes válasza „igaz” vagy „hamis” lehet.' using errcode = 'P0001';
  end if;
  if v_type = 'text' and v_correct_text is null then
    raise exception '[geo] A szöveges kérdéshez helyes válasz kell.' using errcode = 'P0001';
  end if;

  if v_type in ('multiple_choice', 'true_false') then
    -- feleletválasztósnál a helyes válasz az opción van, a correct_text felesleges
    if v_type = 'multiple_choice' then v_correct_text := null; end if;
    v_accepted := '{}';
  end if;
  if v_type = 'image' and v_n_opts > 0 then v_correct_text := null; v_accepted := '{}'; end if;
  if v_type = 'true_false' then v_correct_text := lower(v_correct_text); end if;

  if v_id is null then
    insert into public.questions (category_id, type, prompt, image_url, image_alt, image_attribution, correct_text,
                                  accepted_answers, explanation, difficulty, source_url, license)
    values (nullif(p->>'category_id', '')::uuid, v_type, v_prompt, v_image, coalesce(p->>'image_alt', ''),
            nullif(p->>'image_attribution', ''), v_correct_text, v_accepted, coalesce(p->>'explanation', ''),
            coalesce((p->>'difficulty')::smallint, 1), nullif(p->>'source_url', ''), nullif(p->>'license', ''))
    returning id into v_id;
  else
    update public.questions set
      category_id = nullif(p->>'category_id', '')::uuid, type = v_type, prompt = v_prompt, image_url = v_image,
      image_alt = coalesce(p->>'image_alt', ''), image_attribution = nullif(p->>'image_attribution', ''),
      correct_text = v_correct_text, accepted_answers = v_accepted, explanation = coalesce(p->>'explanation', ''),
      difficulty = coalesce((p->>'difficulty')::smallint, 1), source_url = nullif(p->>'source_url', ''),
      license = nullif(p->>'license', '')
    where id = v_id;
    if not found then raise exception '[geo] A kérdés nem található.' using errcode = 'P0001'; end if;
    delete from public.question_options where question_id = v_id;
    delete from public.question_countries where question_id = v_id;
  end if;

  insert into public.question_countries (question_id, country_id)
  select v_id, c::uuid from (select distinct jsonb_array_elements_text(v_countries) as c) s;

  if v_type = 'multiple_choice' or (v_type = 'image' and v_n_opts > 0) then
    insert into public.question_options (question_id, label, is_correct, position)
    select v_id, btrim(o->>'label'), coalesce((o->>'is_correct')::boolean, false), (ord - 1)::smallint
    from jsonb_array_elements(v_options) with ordinality as t(o, ord);
  end if;

  return v_id;
end $$;

revoke all on function public.admin_save_question(jsonb) from public, anon;
grant execute on function public.admin_save_question(jsonb) to authenticated;

------------------------------------------------------------------------
-- 3. Storage: nyilvánosan olvasható bucket, csak admin írhat.
--    Ha a policy-létrehozás jogosultsághiány miatt elbukik (hosted Supabase egyes esetei),
--    a docs/SUPABASE_SETUP.md leírja a kézi beállítást a Dashboardon.
------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('question-images', 'question-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

do $$
begin
  drop policy if exists qi_select on storage.objects;
  drop policy if exists qi_admin_insert on storage.objects;
  drop policy if exists qi_admin_update on storage.objects;
  drop policy if exists qi_admin_delete on storage.objects;
  create policy qi_select on storage.objects for select to authenticated using (bucket_id = 'question-images');
  create policy qi_admin_insert on storage.objects for insert to authenticated
    with check (bucket_id = 'question-images' and public.is_admin());
  create policy qi_admin_update on storage.objects for update to authenticated
    using (bucket_id = 'question-images' and public.is_admin())
    with check (bucket_id = 'question-images' and public.is_admin());
  create policy qi_admin_delete on storage.objects for delete to authenticated
    using (bucket_id = 'question-images' and public.is_admin());
exception when insufficient_privilege then
  raise notice 'storage.objects policy-k nem hozhatók létre ebből a szerepkörből – állítsd be kézzel (docs/SUPABASE_SETUP.md).';
end $$;
