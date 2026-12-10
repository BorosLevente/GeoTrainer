# Ismert problémák és korlátok

## Kiadást blokkoló
1. ~~Next.js 14 biztonsági figyelmeztetések~~ – megoldva: Next 16.5, React 19, Zod 4, Vitest 5; `npm audit`: 0 sebezhetőség.
2. **Valódi Supabase-en nem tesztelt.** A `SupabaseStore`, a Supabase Auth folyamatok (regisztráció, e-mail-megerősítés, jelszó-visszaállítás, anonim vendég → fiók, fióktörlés `auth.admin.deleteUser`-rel) kódja kész és típusellenőrzött, de futtatva csak demo módban volt. A séma és az RLS PGlite-on tesztelt.
3. **Seed-tartalom lektorálása.** A ~180 kérdés és tananyag nyilvános tényeken alapul, forrással, de emberi szakmai ellenőrzés nélkül nem adható ki.
4. **Jogi oldalak piszkozatok** (adatkezelési tájékoztató, felhasználási feltételek).

## Funkcionális korlátok
- **Lapszintű 404 HTTP 200-zal.** Az `(app)` csoport `loading.tsx`-e miatt a válasz streamelt; ha egy oldal `notFound()`-ot hív (pl. diák az /admin oldalon), a tartalom a 404-oldal, de a státuszkód 200. Az API-végpontok helyes 401/403/404 kódot adnak, és adat nem szivárog. Javítás: a jogosultság-ellenőrzés áthelyezése a proxy-ba, vagy a loading-határ szűkítése.
- **Rate limit folyamaton belüli memóriában** (`lib/server/rate-limit.ts`): több szerverpéldány (Vercel) között nem közös. Megosztott tár (Redis) kell nagyobb forgalomhoz.
- **Demo mód** egyetlen folyamatra és helyi fájlra készült (nincs zárolás párhuzamos folyamatok között); csak helyi kipróbálásra.
- **Képes kérdés** (`image` típus) a sémában és a gyakorlóban támogatott, de a seedben nincs, mert nincs ellenőrzött licencű képanyag. Képfeltöltés helyett jelenleg URL + kötelező licencmező.
- **Street View mód** kulcs nélkül kikapcsolt; a seedben nincs Street View-koordinátás kérdés (helyszínt nem találunk ki – moderátori felvétel és lefedettség-ellenőrzés kell).
- **i18n:** a szótárszerkezet (`lib/i18n/dictionaries.ts`, hu/en) megvan, de a felület szövegeinek nagy része még közvetlenül magyarul van a komponensekben; angol nyelvű felület nincs.
- **Ranglista** kérésenként számolja a heti XP-t; néhány ezer felhasználó felett gyorsítótár / materializált nézet kell.
- **`tests-integration/rls.integration.test.ts`** a 0005-ös sémára íródott, a 0007 után frissíteni kell.
- **Régi dokumentumok:** a `docs/` alatti Phase 1.1 dokumentumok (DEVELOPMENT_STATUS, SUPABASE_SETUP, TESTING, CLAUDE_HANDOFF, FEATURES, DATABASE_SCHEMA) részben elavultak; a fejlécük jelzi, melyik új dokumentum váltja őket.

## Megszüntetett (szándékos) változások a korábbi verzióhoz képest
- A böngészőből közvetlenül Supabase-be író gyakorlás (`PracticeClient`, `lib/practice/{session,persistence,tracker,stats,filters}.ts`) és a régi admin-felület (`AdminCrud`, `AdminTabs`, `ImageUpload`, régi `QuestionEditor`, `StatsView`) eltávolítva: a kliensoldali értékelés ellentmondott a specifikációnak (a helyes válasz nem lehet a böngészőben a válaszadás előtt), és a 0007-es migráció ezeket a táblákat el is zárja a klienstől. Helyettük: szerveroldali BFF (`lib/server/`), docs/ARCHITECTURE.md ADR-1.

- Az új (Európán kívüli, meta- és regionális) kérdések lektorálatlanok; a meta-jegyek „indicator” jellegűek. Kiadás előtt emberi ellenőrzés szükséges.
- Supabase-ben az új tartalomhoz a `supabase/seed.sql` újrafuttatása kell (idempotens, meglévő sorokat nem ír felül).
- A kampány a felhasználó összes kísérletét lekéri; nagyon sok kísérletnél (Supabase alapértelmezett 1000 soros limit) a régi körök kimaradhatnak a számításból.
- Windows alatt a zászló-emojik helyett országkód betűk jelennek meg a kampány-ösvényen.

- Plonk It-képek: a képszerver hotlink-védett; a letöltéshez a Plonk It üzemeltetőjének kifejezett technikai hozzájárulása (pl. képcsomag vagy engedélyezett letöltés) kell, utána `PLONKIT_IMAGES=1 node scripts/import-plonkit.mjs`.
- Az útmutatók és a belőlük generált kérdés-opciók angol nyelvűek (fordítás: „Magyar fordítás (Google)” link). Bosznia-Hercegovina, Moldova, Koszovó útmutatója nem volt elérhető az importnál.
