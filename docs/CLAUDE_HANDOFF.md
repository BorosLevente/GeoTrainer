> **Elavult (Phase 1.1 állapot).** Az aktuális információ: CONTINUATION_STATE.md. Ez a fájl történeti referencia.

# Átadási dokumentum (Phase 1.1.1 után)

Ezt a dokumentumot és a ZIP-et együtt olvasva egy új Claude-fiók önállóan folytathatja a munkát.

## Cél és stack
Magyar GeoGuessr-tanuló webapp diák + tanár részére (külön fiók, külön statisztika); később publikus. Stack (ne cseréld): Next.js 14 App Router, React 18, TypeScript strict, Tailwind 3, Supabase (Postgres/Auth/Storage), Recharts, Zod, React Hook Form, Lucide, Vitest, npm. Dizájn: sötét grafit, kék/cián akcentus, reszponzív, magyar UI.

## Munkakörnyezeti szabályok (a felhasználóval megállapodott)
- A felhasználó Windows + PowerShell, saját gépen futtat mindent; nincs Claude Code. Te sandboxban dolgozol: ott futtathatsz npm-et, vitestet, tsc-t, lintet, buildet (a Google Fonts hiányzik → `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` mock a repón kívül), sőt `apt-get install postgresql` után helyi Postgrest is (lásd lent).
- Soha ne állítsd, hogy valamit teszteltél, ha nem futtattad. Különösen: valódi Supabase nincs, böngésző nincs.
- Ne találj ki kulcsokat/adatot; service_role kulcs nem kerülhet kódba/`.env.local`-ba. Ne másolj ellenőrizetlen Plonkit-tartalmat. Ne írd újra a projektet, ne törölj működő funkciót/tesztet, a korábbi migrationöket ne módosítsd – újat adj hozzá (0006, …).
- A válaszok magyarul; hosszú munkát részekre bontva, minden rész végén: kész/hátralévő fájlok.

## Szerkezet és kulcsfájlok
Lásd `ARCHITECTURE.md`. Gyorstérkép:
- Üzleti logika (tesztelt): `lib/practice/{normalize,filters,session,persistence,tracker,stats}.ts`, `lib/questions.ts`, `lib/favorites.ts`, `lib/errors.ts`, `lib/permissions.ts`, `lib/schemas.ts`.
- Szerver: `lib/data.ts` (`{adat, error}`), `lib/supabase/{server,client,middleware,require-admin,env}.ts`.
- UI: `components/PracticeClient.tsx` (a mentési logikát a `lib/practice/tracker.ts` `SessionTracker` osztálya adja), `AdminTabs/AdminCrud/QuestionEditor/ImageUpload`, `FavoriteButton/FavoritesList/ClueList`, `Notice`.
- SQL: `supabase/migrations/0001–0005`, `supabase/tests/{local_stub,rls_local_check}.sql`.
- Tesztek: `tests/*.test.ts` (108; közte `session-tracker.test.ts` és `tests/helpers/fake-supabase.ts`), `tests-integration/rls.integration.test.ts` (14, valós Supabase).

## Kulcsdöntések (miért van így)
1. **Jogosultság az adatbázisban**: oszlopjogok + RLS + trigger + `SECURITY DEFINER` RPC. A `profiles.role` kliensről nem írható; admin-kinevezés SQL Editorból. Az admin nem lát más gyakorlási adatot (szándékos, tesztelt).
2. **Atomi kérdésmentés**: `admin_save_question(p jsonb)` RPC, a szerver is újraellenőrzi a szabályokat; a kliens zod-validációja (`lib/questions.ts`) ezt tükrözi – ha az egyiket módosítod, a másikat is.
3. **Hibaüzenetek**: minden DB/hálózati hiba `friendlyError`-on megy át; a `[geo] …` előtagú RPC-üzenetek szándékosan láthatók. Nyers `error.message`-et ne jeleníts meg.
4. **Gyakorlás mentése** (Phase 1.1.1-ben megerősítve): a mentési állapot a `SessionTracker`-ben él (`lib/practice/tracker.ts`), a komponens csak tükrözi. Szabályok: (a) a mentésre váró sor **csak sikeres `saveAttempt` után** törlődik, hibánál megmarad; (b) a mentés idempotens (`upsert`, `onConflict: session_id,question_id`, `ignoreDuplicates`), ugyanarra a kérdésre egyszerre csak egy mentés fut; (c) a beküldés zárolása (`submit()` – `try/finally`) logikai, nem kérdésazonosítóhoz kötött, és minden kimenetnél feloldódik; a „megválaszolt” jelölés munkamenetenként él; (d) `abortGuard()`: folyamatban lévő vagy mentetlen válasz mellett a megszakítás/lezárás tiltott, **semmit nem törlünk** (a komponens csak ezután hívhat `reset()`-et); (e) a lezárás (`finish()`) csak mentett válaszok után, egyszer, és csak az adatbázis visszaigazolása után számít sikeresnek (`finishSession` a frissített sort visszaolvassa: az RLS hiba nélkül 0 sort is érinthet); sikertelen lezárás újrapróbálható; (f) minden aszinkron eredményt „generáció” véd, így egy lecserélt munkamenet késői válasza nem írhat az újba. Továbblépni csak `saved` után lehet; az összegzés csak mentett válaszokból készül. Az attempts beszúrás lezárt munkamenetbe tilos (RLS), ezért a lezárás csak az utolsó mentés után történik, és lezárás alatt/után a beküldés elutasított.
5. **Többországos kérdés**: `attempts.expected_country_id` null; a statisztika a kérdés aktuális `question_countries`-ából dönt (`countryKey`). Következmény: ha az admin utólag módosítja egy kérdés országait, a korábbi válaszok újrasorolódnak.
6. **Kérdéstörlés** törli a hozzá tartozó válaszokat (FK cascade) – ismert kompromisszum (SECURITY.md); a javasolt fejlesztés az archiválás.
7. Admin „nyers” fülek a `question_options`/`question_countries` táblákhoz megszűntek (a kérdésszerkesztő váltja ki).

## Hogyan futtass ellenőrzést a sandboxban
```bash
npm install && npm test && npm run typecheck && npm run lint
NEXT_FONT_GOOGLE_MOCKED_RESPONSES=/tmp/fontmock.js npx next build   # a mock-fájl: {"<font css url>": "@font-face{...}"}
# helyi SQL-ellenőrzés
apt-get update && apt-get install -y postgresql && pg_ctlcluster 16 main start
su postgres -c "psql -c 'create database geo'"
for f in supabase/tests/local_stub.sql supabase/migrations/000{1,2,3,4,5}_*.sql supabase/tests/rls_local_check.sql; do su postgres -c "psql -q -d geo -f $PWD/$f"; done
```
(a `rls_local_check.sql` kimenetében minden sor `PASS` kell legyen.)

## Állapot
Lásd `DEVELOPMENT_STATUS.md` (mi lett ellenőrizve és mi nem). Röviden: kód + egységtesztek + helyi Postgres-ellenőrzés rendben; **valódi Supabase és böngésző még nem**.

## Következő feladatok (prioritás szerint)
0. Phase 1.1.1 lezárása: a felhasználó futtassa a PowerShell-ellenőrzéseket (`npm install`, `npm test` → 108, `typecheck`, `lint`, `build`), majd a kézi böngészős próbát a gyakorlás hibaágaira (hálózat megszakítása válaszadás/lezárás közben, megszakítás gomb, új gyakorlás). A `PracticeClient` komponens automatikus teszttel nincs lefedve.
1. A felhasználó futtassa a migrationöket + ellenőrzőlistát; a talált hibák javítása (kérd el a pontos hibaüzeneteket/képernyőképet).
2. `npm run test:integration` teszt-projekten; hibák javítása (új migrationnel, ha SQL-t érint).
3. Országadat-import ellenőrzött forrásból (forrás/licenc kitöltve) – az admin felületen vagy egyszeri, felhasználó által futtatott szkripttel (service_role csak ott, soha a repóban).
4. Lapozás az admin listákban; kérdés-archiválás; árva képek takarítása.
5. Phase 2: Plonkit-importer – előbb a felhasználási feltételek/licencek tisztázása a felhasználóval.

## Környezeti változók
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (mindkettő nyilvános). Integrációs teszthez (csak PowerShell-munkamenetben): `TEST_SUPABASE_URL`, `TEST_SUPABASE_ANON_KEY`, `TEST_SUPABASE_SERVICE_ROLE_KEY`.
