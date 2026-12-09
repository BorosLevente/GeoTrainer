-- GeoTrainer – 0006: új kérdéstípusok (külön migrációban, mert az enum-bővítés
-- nem használható ugyanabban a tranzakcióban, amelyben létrejön).
-- country: a válasz egy ország (a question_countries pontosan egy sora)
-- region:  a válasz egy országon belüli régió (questions.region_id)
alter type public.question_type add value if not exists 'country';
alter type public.question_type add value if not exists 'region';
