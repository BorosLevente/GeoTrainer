> **Elavult (Phase 1.1 állapot).** Az aktuális információ: ARCHITECTURE.md és GEOTRAINER_MASTER_SPECIFICATION.md. Ez a fájl történeti referencia.

# Adatbázis
Táblák: profiles, countries, categories, clues, clue_images, questions, question_countries (N:M), question_options, practice_sessions, attempts, favorites. Storage: `question-images` bucket.

## Migrationök (sorrendben, a korábbiakat nem módosítjuk)
| Fájl | Tartalom |
|---|---|
| `0001_schema.sql` | táblák, indexek, `updated_at` triggerek, `handle_new_user` |
| `0002_rls.sql` | alap RLS (a profil-szabályok hibásak voltak, a 0004 felülírja) |
| `0003_seed_categories.sql` | kategóriák (országok/kérdések nincsenek seedelve) |
| `0004_security_hardening.sql` | **RLS-javítás**, oszlopszintű jogok, `anon` kizárása, szerep-védelem trigger, attempts-megszorítások |
| `0005_admin_questions_storage.sql` | `questions.image_alt/image_attribution`, `admin_save_question` RPC, `question-images` bucket + Storage-policyk |

## Fontos szabályok
- `attempts`: `unique(session_id, question_id)` → duplikációmentes; beszúrás csak saját, **le nem zárt** munkamenetbe; módosítás/törlés kliensről nincs; `time_ms` 0…3 600 000. `expected_country_id` csak akkor kitöltött, ha a kérdés pontosan egy országhoz tartozik; a statisztika a kérdés *aktuális* ország-kapcsolataiból számol (join).
- `profiles`: felhasználó csak a `display_name` oszlopot írhatja (oszlopjog); `role`/`id` módosítását trigger is tiltja nem-DB-admin szerepkörnek. Szerepet csak SQL Editorból (postgres) lehet állítani.
- `practice_sessions`: saját sor; kliens csak a `finished_at`-ot módosíthatja.
- `favorites`: saját sor; select/insert/delete.
- Tartalmi táblák: bejelentkezve olvasható, írás csak `is_admin()`.
- `anon`: semmilyen táblajog.
- Törlési láncok: ország törlése → tananyagai és kérdés-kapcsolatai törlődnek (kérdések maradnak); kategória törlése → `category_id` null; **kérdés törlése → a hozzá tartozó mentett válaszok is törlődnek** (FK cascade, RLS-t megkerüli) – a felület figyelmeztet.
- Forrás-/licencmezők: countries, clues, clue_images, questions.
