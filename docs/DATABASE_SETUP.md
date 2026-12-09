# Adatbázis beállítása (Supabase)

> Állapot: a migrációk és a seed **valódi PostgreSQL-en (PGlite) lefutnak és az RLS-szabályok tesztelve vannak** (`npm run db:check`, `tests/db.test.ts`). **Valódi Supabase-projekten még nem futottak** – az első telepítésnél kövesd végig az alábbi ellenőrzéseket.

## 1. Projekt létrehozása
1. supabase.com › New project. Régió: Frankfurt (eu-central-1) ajánlott. Az adatbázis-jelszót jelszókezelőbe mentsd.
2. Project Settings › API: jegyezd fel a Project URL-t, az `anon public` és a `service_role` kulcsot → `.env.local` (docs/ENVIRONMENT_VARIABLES.md).

## 2. Migrációk (SORRENDBEN, SQL Editorban vagy `supabase db push`-sal)
| Fájl | Tartalom |
|---|---|
| `0001_schema.sql` | alap táblák (profiles, countries, categories, questions, sessions, attempts …), profil-trigger |
| `0002_rls.sql` | első RLS-szabályok |
| `0003_seed_categories.sql` | alap kategóriák |
| `0004_security_hardening.sql` | jogosultság-szigorítás (role oszlop védelme, anon tiltás) |
| `0005_admin_questions_storage.sql` | admin kérdésmentő függvény, `question-images` Storage bucket |
| `0006_question_type_values.sql` | kérdéstípus-értékek |
| `0007_geotrainer_core.sql` | a teljes specifikáció sémája: moderációs státuszok, források, régiók, SRS-progress, osztályok, feladatok, jelentések, audit, jelvények, beállítások; **a helyes válaszokat tartalmazó táblák és az eredményírás a klienstől elzárva** |

Már működő projekten (amelyen 0001–0005 futott) elég a 0006 és 0007. A 0007 a meglévő kérdéseket nem törli; a régi kérdések `approved` státuszt kapnak.

> Visszafordíthatatlan művelet nincs a migrációkban (nincs `drop table` adatot tartalmazó táblán). Éles adatbázison mégis készíts előtte mentést (Database › Backups).

## 3. Kezdő tartalom
```powershell
npm run seed:sql
```
Ez a `supabase/seed.sql` fájlt (újra)generálja a `lib/seed/` kurált tartalmából (46 ország, ~180 jóváhagyott kérdés, tananyag, összehasonlítások). Futtasd az SQL Editorban. Idempotens (többször futtatható). Demo fiókokat és jelszavakat **nem** tartalmaz.

> A seed kérdései nyilvános, ellenőrizhető tényeken alapulnak (ISO 3166, nemzetközi gépjárműjelzések, TLD-k, hívószámok, közlekedési oldal) forrásmegjelöléssel, de kiadás előtt **emberi lektorálás szükséges** (minden seed-kérdés `review_note` mezője ezt jelzi).

## 4. Auth-beállítások
- Authentication › Sign In / Providers › Email: bekapcsolva. „Confirm email” ajánlott.
- **Allow anonymous sign-ins: BE** (a vendégmódhoz; enélkül a „Folytatás vendégként” gomb hibát ad).
- URL Configuration: Site URL = `http://localhost:3000` (élesben a domain); Redirect URLs: `http://localhost:3000/auth/callback`, élesben `https://<domain>/auth/callback`.
- OAuth: docs/OAUTH_SETUP.md.

## 5. Első admin
Admin jogot kliensről szándékosan nem lehet adni. Regisztrálj, majd az SQL Editorban:
```sql
update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'TE@PELDA.HU');
```
Moderátori / tanári szerepet ezután az Adminisztráció › Felhasználók fülön adhatsz.

## 6. Ellenőrzés telepítés után
1. `select count(*) from public.questions where status = 'approved';` → > 100.
2. Böngészőben bejelentkezve a DevTools konzolban egy közvetlen lekérés a `questions` táblára (anon kulccsal) **permission denied** hibát kell adjon – a helyes válaszok csak a szerveren keresztül érhetők el.
3. Futtass egy gyakorlási kört, majd nézd meg a Statisztikák oldalt.
4. Opcionális: `supabase/tests/rls_local_check.sql` és `tests-integration/` (külön teszt-projekttel, docs/TESTING.md) – **figyelem: a `tests-integration/` a 0005-ös állapotra készült, a 0007 utáni frissítése nyitott feladat (docs/KNOWN_ISSUES.md).**

## Helyi ellenőrzés Docker nélkül
```powershell
npm run db:check
```
A migrációkat és a seedet egy beágyazott PostgreSQL-ben (PGlite) futtatja Supabase-stubokkal (`supabase/tests/local_stub.sql`), és valódi `authenticated` / `anon` szerepkörökkel ellenőrzi az RLS-t.
