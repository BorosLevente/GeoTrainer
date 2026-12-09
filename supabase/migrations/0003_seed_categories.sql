-- Csak kategóriák; országadatok importját lásd docs/CLAUDE_HANDOFF.md (ellenőrzött forrásból).
insert into public.categories (slug, name_hu, description) values
 ('driving-side','Közlekedési oldal','Bal- vagy jobbkormányos közlekedés'),
 ('bollards','Terelőoszlopok','Útszéli terelőoszlopok jellegzetességei'),
 ('road-markings','Útburkolati jelek','Sávjelzések, szegélyvonalak'),
 ('signs','Táblák','Közlekedési és utcanév-táblák'),
 ('license-plates','Rendszámok','Rendszámformák és színek'),
 ('vegetation','Növényzet és táj','Jellegzetes növényzet, domborzat'),
 ('architecture','Építészet','Épülettípusok, tetők'),
 ('language-script','Nyelv és írás','Nyelvek és írásrendszerek'),
 ('car-meta','Autó és kamera','Kamerameta, autófajták')
on conflict (slug) do nothing;
-- Admin kinevezése (kézzel, SQL szerkesztőből):
-- update public.profiles set role = 'admin' where id = '<USER-UUID>';
