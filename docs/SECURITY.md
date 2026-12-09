> **Elavult (Phase 1.1 állapot).** Az aktuális információ: ARCHITECTURE.md és GEOTRAINER_MASTER_SPECIFICATION.md. Ez a fájl történeti referencia.

# Biztonság

## Modell
- Hitelesítés: Supabase Auth. Szerepkör: `profiles.role` (`user` | `admin`).
- Minden hozzáférési döntés az **adatbázisban** dől el (RLS + oszlopjogok + `SECURITY DEFINER` RPC). A kliensoldali ellenőrzések (gombok elrejtése, `sanitizeProfileUpdate`, validáció) csak UX-védőhálók.
- Az alkalmazás kizárólag az **anon kulcsot** használja, a bejelentkezett felhasználó tokenjével. A `service_role` kulcsot semmi nem használja (a `tests/security.test.ts` ezt a teljes `app/`, `components/`, `lib/`, `middleware.ts`, `types/` fájlokra ellenőrzi).

## A 10 követelmény és a megoldás
| # | Követelmény | Megoldás |
|---|---|---|
| 1 | Csak a saját profilt módosíthatja | `profiles_update_own` (`id = auth.uid()`) + csak `display_name` oszlopjog |
| 2 | Nem adhat magának admint | `role` oszlopra nincs UPDATE jog + `protect_profile_columns` trigger |
| 3 | Admin szerveroldalon ellenőrzött | `is_admin()` (security definer) az RLS-ben és az RPC-ben; `/admin` szerveroldalon is ellenőriz (`checkAdmin`) |
| 4 | Kliensoldalról nem kerülhető meg | az ellenőrzések adatbázisban vannak; a kliens csak a user tokenjét birtokolja |
| 5 | Más felhasználó munkamenetei/válaszai nem elérhetők | `user_id = auth.uid()` szabályok |
| 6 | Tanár és diák külön fiók, külön statisztika | minden felhasználói adat `user_id`-hoz kötött; nincs megosztás |
| 7 | A tanár nem kap automatikus admint | az új profil mindig `user` (`handle_new_user`); a trigger tiltja a kliensről történő módosítást |
| 8 | Az admin sem fér más gyakorlási adataihoz | a sessions/attempts/favorites szabályaiban nincs `is_admin()` (tesztelve) |
| 9 | Publikus/anon korlátozva | `revoke all … from anon`; minden policy `to authenticated` |
| 10 | service_role nincs kliensben | kód-szkennelő teszt; `.env.example` figyelmeztet; `.gitignore` védi az `.env*` fájlokat |

## Szándékos kompromisszumok / ismert kockázatok
- **Admin = nagy hatalom a tartalmon.** Az admin törölhet kérdést, és az FK-cascade miatt ezzel a felhasználók ahhoz tartozó mentett válaszai is törlődnek (nem az admin látja, de megszűnnek). A felület figyelmeztet. Phase 2 javaslat: „archivált” jelző a törlés helyett.
- **Admin-kinevezés kézzel** (SQL Editor). Nincs felhasználókezelő UI, hogy kliensről semmilyen úton ne legyen szerepmódosítás.
- **Nyilvános bucket**: a `question-images` képei URL ismeretében bárki számára olvashatók (a feltöltés csak adminnak engedélyezett). Ne tölts fel bizalmas képet. Ha privát bucket kell: signed URL-ek szükségesek (Phase 2).
- **Képfeltöltés ellenőrzése**: a méret/típus korlátot a bucket (szerver) és a kliens is ellenőrzi; a bucket MIME-típus alapján szűr, tartalmat nem vizsgál.
- **E-mail-megerősítés/jelszóházirend**: a Supabase Auth beállításain múlik (nem ennek a repónak a része).
- A `[geo] …` előtagú RPC-hibaüzenetek szándékosan jelennek meg a felhasználónak; minden más hiba általános magyar szöveggé alakul (`lib/errors.ts`).

## Mit nem ellenőriztünk valós környezetben
A policyk viselkedése valós PostgreSQL 16-on, Supabase-szerű stubokkal (`auth.uid()`, szerepkörök) ellenőrizve lett (`supabase/tests/rls_local_check.sql`), de **valódi Supabase-projekten nem** – különösen a Storage-policyk, az Auth-trigger és a PostgREST-viselkedés nem. Futtasd a `tests-integration/` csomagot egy teszt-projekten (`docs/TESTING.md`), mielőtt éles felhasználót engedsz be.
