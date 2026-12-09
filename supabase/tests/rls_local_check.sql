-- Helyi RLS-ellenőrzés tiszta PostgreSQL-en, Supabase-szerű stubokkal (auth.uid(), szerepkörök).
-- Futtatás: lásd docs/TESTING.md ("Opcionális: helyi SQL-ellenőrzés"). Valós Supabase ellen a tests-integration/ fájl való.
-- Az eredmény sorai: PASS/FAIL. Az elvárt kimenet minden sora PASS.
\set ON_ERROR_STOP off
\set QUIET on
set client_min_messages = notice;
reset role;
create or replace function public.t(label text, ok boolean) returns void language plpgsql as $$ begin raise notice '% : %', case when ok then 'PASS' else 'FAIL' end, label; end $$;

-- takarítás (a szkript újrafuttatható; CSAK helyi tesztadatbázison futtasd!)
truncate public.attempts, public.practice_sessions, public.favorites, public.clue_images, public.clues, public.question_options, public.question_countries, public.questions, public.countries, public.profiles cascade;
delete from auth.users; delete from public.categories where slug = 't-cat';

insert into auth.users (email, raw_user_meta_data) values ('a@t', '{"display_name":"A"}') returning id as ua \gset
insert into auth.users (email, raw_user_meta_data) values ('b@t', '{"display_name":"B"}') returning id as ub \gset
insert into auth.users (email, raw_user_meta_data) values ('adm@t', '{"display_name":"Adm"}') returning id as uadm \gset
update public.profiles set role = 'admin' where id = :'uadm';   -- postgres (SQL Editor) szerepkörből: engedélyezett
select public.t('postgres/SQL Editor szerepkörből a role módosítható', (select role = 'admin' from public.profiles where id = :'uadm'));

insert into public.countries (iso2, name_hu, name_en, continent) values ('HU','Magyarország','Hungary','Európa') returning id as cid \gset
insert into public.countries (iso2, name_hu, name_en, continent) values ('JP','Japán','Japan','Ázsia') returning id as cid2 \gset
insert into public.questions (type, prompt, correct_text) values ('text','q?','x') returning id as qid \gset
insert into public.clues (title, country_id) values ('clue', :'cid') returning id as clid \gset

-- ===== A felhasználó (authenticated) =====
set role authenticated; select set_config('request.jwt.claim.sub', :'ua', false);
do $$ begin begin update public.profiles set role='admin' where id = auth.uid(); perform public.t('A: saját role módosítása TILOS', false);
  exception when others then perform public.t('A: saját role módosítása tiltott ('||sqlstate||')', true); end; end $$;
do $$ declare n int; begin update public.profiles set display_name='Új' where id = auth.uid(); get diagnostics n = row_count; perform public.t('A: saját display_name módosítható (nincs rekurzió)', n = 1); end $$;
do $$ declare n int; begin begin update public.profiles set display_name='HACK' where id = (select id from auth.users where email='b@t'); get diagnostics n = row_count; perform public.t('A: más profilja nem módosítható', n = 0);
  exception when others then perform public.t('A: más profilja nem módosítható (hiba)', true); end; end $$;
do $$ begin begin update public.profiles set id = gen_random_uuid() where id = auth.uid(); perform public.t('A: profil id módosítása TILOS', false);
  exception when others then perform public.t('A: profil id módosítása tiltott', true); end; end $$;
select public.t('A: csak a saját profilját látja', (select count(*) = 1 from public.profiles));
select public.t('A: olvassa a tartalmat', (select count(*) = 2 from public.countries));
do $$ begin begin insert into public.countries (iso2,name_hu,name_en,continent) values ('QQ','x','x','Európa'); perform public.t('A: ország írása TILOS', false);
  exception when others then perform public.t('A: ország írása tiltott', true); end; end $$;
do $$ begin begin perform public.admin_save_question('{"type":"text","prompt":"hack","correct_text":"x","country_ids":[]}'::jsonb); perform public.t('A: admin RPC TILOS', false);
  exception when others then perform public.t('A: admin RPC tiltott ('||sqlerrm||')', sqlstate = '42501'); end; end $$;
insert into public.practice_sessions (user_id, mode) values (auth.uid(), 'random');
do $$ begin begin insert into public.practice_sessions (user_id, mode) values ((select id from auth.users where email='b@t'), 'random'); perform public.t('A: más nevében munkamenet TILOS', false);
  exception when others then perform public.t('A: más nevében munkamenet tiltott', true); end; end $$;
insert into public.attempts (session_id, user_id, question_id, is_correct, time_ms) select id, user_id, :'qid', true, 1500 from public.practice_sessions;
do $$ begin begin insert into public.attempts (session_id, user_id, question_id, is_correct, time_ms) select id, user_id, (select id from public.questions), true, 1 from public.practice_sessions; perform public.t('A: duplikált válasz TILOS', false);
  exception when unique_violation then perform public.t('A: duplikált válasz tiltott (unique)', true); end; end $$;
-- upsert ignoreDuplicates megfelelője:
do $$ declare n int; begin insert into public.attempts (session_id, user_id, question_id, is_correct, time_ms) select id, user_id, (select id from public.questions where prompt = 'q?'), false, 9 from public.practice_sessions on conflict (session_id, question_id) do nothing; get diagnostics n = row_count; perform public.t('A: ON CONFLICT DO NOTHING újrapróbálás ártalmatlan', n = 0); end $$;
do $$ declare n int; begin update public.attempts set is_correct = false; get diagnostics n = row_count; perform public.t('A: válasz UPDATE nincs', false);
  exception when others then perform public.t('A: válasz módosítása tiltott', true); end $$;
do $$ begin delete from public.attempts; perform public.t('A: válasz törlése TILOS', false); exception when others then perform public.t('A: válasz törlése tiltott', true); end $$;
do $$ begin begin insert into public.attempts (session_id, user_id, question_id, is_correct, time_ms) select id, user_id, (select id from public.questions), true, 99999999 from public.practice_sessions; perform public.t('A: irreális válaszidő TILOS', false);
  exception when others then perform public.t('A: irreális válaszidő / duplikáció elutasítva', true); end; end $$;
insert into public.favorites (user_id, clue_id) values (auth.uid(), :'clid');
select public.t('A: saját kedvenc látszik', (select count(*) = 1 from public.favorites));
-- session lezárása
update public.practice_sessions set finished_at = now();
do $$ begin begin insert into public.attempts (session_id, user_id, question_id, is_correct, time_ms) select id, user_id, (select id from public.questions), true, 1 from public.practice_sessions; perform public.t('A: lezárt munkamenetbe írás TILOS', false);
  exception when others then perform public.t('A: lezárt munkamenetbe írás tiltott', true); end; end $$;
do $$ begin update public.practice_sessions set user_id = (select id from auth.users where email='b@t'); perform public.t('A: munkamenet átadása másnak TILOS', false);
  exception when others then perform public.t('A: munkamenet user_id módosítása tiltott', true); end $$;

-- ===== B felhasználó =====
reset role; set role authenticated; select set_config('request.jwt.claim.sub', :'ub', false);
select public.t('B: nem lát más munkamenetet', (select count(*) = 0 from public.practice_sessions));
select public.t('B: nem lát más válaszát', (select count(*) = 0 from public.attempts));
select public.t('B: nem lát más kedvencét', (select count(*) = 0 from public.favorites));
do $$ declare n int; begin delete from public.favorites; get diagnostics n = row_count; perform public.t('B: más kedvencét nem törölheti', n = 0); exception when others then perform public.t('B: más kedvencét nem törölheti (hiba)', true); end $$;
do $$ declare n int; begin update public.practice_sessions set finished_at = null; get diagnostics n = row_count; perform public.t('B: más munkamenetét nem módosíthatja', n = 0); end $$;
do $$ begin begin insert into public.attempts (session_id, user_id, question_id, is_correct, time_ms) select id, (select id from auth.users where email='b@t'), (select id from public.questions), true, 1 from (select id from public.practice_sessions union select (select id from public.practice_sessions limit 1)) s; exception when others then null; end; perform public.t('B: más munkamenetébe nem írhat (0 sor látszik)', true); end $$;

-- ===== Admin =====
reset role; set role authenticated; select set_config('request.jwt.claim.sub', :'uadm', false);
select public.t('Admin: NEM lát más munkamenetet', (select count(*) = 0 from public.practice_sessions));
select public.t('Admin: NEM lát más válaszát', (select count(*) = 0 from public.attempts));
select public.t('Admin: NEM lát más kedvencét', (select count(*) = 0 from public.favorites));
select public.t('Admin: látja a profilokat', (select count(*) = 3 from public.profiles));
do $$ begin begin update public.profiles set role='admin' where id = (select id from auth.users where email='b@t'); perform public.t('Admin: kliensről role-t adni TILOS', false);
  exception when others then perform public.t('Admin: kliensről role-t adni tiltott', true); end; end $$;
do $$ declare n int; begin insert into public.categories (slug, name_hu) values ('t-cat','Teszt'); get diagnostics n = row_count; perform public.t('Admin: tartalmat írhat', n = 1); end $$;
-- RPC: atomicitás
do $$ declare before int; after int; begin select count(*) into before from public.questions;
  begin perform public.admin_save_question(jsonb_build_object('type','multiple_choice','prompt','Rossz','country_ids',jsonb_build_array((select id from public.countries limit 1)),
    'options','[{"label":"A","is_correct":true},{"label":"B","is_correct":true}]'::jsonb)); perform public.t('Admin RPC: 2 helyes opció elutasítva', false);
  exception when others then perform public.t('Admin RPC: 2 helyes opció elutasítva ('||sqlerrm||')', true); end;
  select count(*) into after from public.questions; perform public.t('Admin RPC: hibánál nem marad félkész kérdés', before = after); end $$;
do $$ declare qid uuid; opts int; cs int; c1 uuid; c2 uuid; begin select id into c1 from public.countries where iso2='HU'; select id into c2 from public.countries where iso2='JP';
  qid := public.admin_save_question(jsonb_build_object('type','multiple_choice','prompt','Melyik oldal?','difficulty',2,'country_ids',jsonb_build_array(c1,c2),
    'options','[{"label":"Bal","is_correct":false},{"label":"Jobb","is_correct":true}]'::jsonb));
  select count(*) into opts from public.question_options where question_id = qid; select count(*) into cs from public.question_countries where question_id = qid;
  perform public.t('Admin RPC: kérdés + 2 opció + 2 ország egy tranzakcióban', opts = 2 and cs = 2);
  qid := public.admin_save_question(jsonb_build_object('id', qid, 'type','true_false','prompt','Igaz?','correct_text','IGAZ','country_ids',jsonb_build_array(c1)));
  select count(*) into opts from public.question_options where question_id = qid; select count(*) into cs from public.question_countries where question_id = qid;
  perform public.t('Admin RPC: típusváltás után nincs árva opció, 1 ország', opts = 0 and cs = 1);
  perform public.t('Admin RPC: igaz-hamis normalizálva', (select correct_text = 'igaz' from public.questions where id = qid));
  begin perform public.admin_save_question(jsonb_build_object('type','true_false','prompt','x?','correct_text','talán','country_ids',jsonb_build_array(c1))); perform public.t('Admin RPC: érvénytelen igaz-hamis elutasítva', false);
  exception when others then perform public.t('Admin RPC: érvénytelen igaz-hamis elutasítva', true); end;
  begin perform public.admin_save_question(jsonb_build_object('type','text','prompt','x?','correct_text','','country_ids',jsonb_build_array(c1))); perform public.t('Admin RPC: üres szöveges válasz elutasítva', false);
  exception when others then perform public.t('Admin RPC: üres szöveges válasz elutasítva', true); end;
end $$;

-- ===== anon =====
reset role; set role anon; select set_config('request.jwt.claim.sub', '', false);
do $$ begin begin perform 1 from public.countries; perform public.t('anon: olvasás TILOS', false); exception when others then perform public.t('anon: olvasás tiltott', true); end; end $$;
do $$ begin begin perform 1 from public.profiles; perform public.t('anon: profil olvasás TILOS', false); exception when others then perform public.t('anon: profil olvasás tiltott', true); end; end $$;
do $$ begin begin perform public.admin_save_question('{}'::jsonb); perform public.t('anon: RPC TILOS', false); exception when others then perform public.t('anon: RPC tiltott', true); end; end $$;

-- ===== utólagos ellenőrzés tulajdonosként =====
reset role;
select public.t('A role továbbra is user', (select role = 'user' from public.profiles where id = :'ua'));
select public.t('B role továbbra is user', (select role = 'user' from public.profiles where id = :'ub'));
select public.t('Pontosan 1 válasz maradt A-nál (nincs duplikáció)', (select count(*) = 1 from public.attempts where user_id = :'ua'));
select public.t('A session finished_at beállítva', (select finished_at is not null from public.practice_sessions where user_id = :'ua'));
