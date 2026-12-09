> **Elavult (Phase 1.1 állapot).** Az aktuális információ: TEST_REPORT.md és KNOWN_ISSUES.md. Ez a fájl történeti referencia.

# Tesztelés

## 1. Egységtesztek (mockolt) – `npm test`
Vitest, `tests/**/*.test.ts`, 108 teszt, Supabase nem kell.
| Fájl | Mit fed |
|---|---|
| `practice.test.ts` | (Phase 1) normalizálás, szűrés, munkamenet-állapotgép, statisztika alapok, űrlapsémák |
| `security.test.ts` | jogosultsági logika; **migrationök statikus elemzése** (profil-policy nem önhivatkozó, role oszlopjog, admin-kivétel hiánya a gyakorlási adatokon, anon revoke, Storage-policyk); `service_role` hiánya a kódban |
| `questions.test.ts` | kérdés-validáció típusonként, több ország, igaz-hamis, szöveges normalizálás, képfájl-korlátok, válaszellenőrzés |
| `persistence.test.ts` | mentés siker/hiba/hálózati kivétel/újrapróbálás/duplikáció, lejárt munkamenet, válaszidő, `finished_at`, nyers hiba nem szivárog |
| `session-tracker.test.ts` | (Phase 1.1.1) a `SessionTracker` valódi viselkedése hibainjektált, in-memory Supabase-utánzattal (`tests/helpers/fake-supabase.ts`): sor megmarad/törlődik, újrapróbálás, nincs duplikáció, `busy` feloldása minden úton, azonos kérdésazonosító két munkamenetben, megszakítás-védelem, lezárás hibája/újrapróbálása/`finished_at`, RLS „0 sor” eset |
| `favorites.test.ts` | hozzáadás/eltávolítás, duplikáció, felhasználónkénti elkülönítés, hibakezelés |
| `stats.test.ts` | többországos kérdések, üres adatbázis, gyenge pontok, munkamenet-számolás |
| `schemas.test.ts` | admin zod-sémák, űrlap-segédek |

**Mutációs ellenpróba** (a fejlesztés során lefuttatva): a régi hibák (első országhoz sorolás, rekurzív profil-policy, admin-kivétel az attempts olvasásánál, „első ország” mentése) szándékos visszaírása után a tesztek elbuktak – tehát a hibákat kimutatják.

**Korlát:** a statikus migration-tesztek szövegelemzések, nem bizonyítják a valós RLS-viselkedést. Ezért kell a 2. és 3. pont.

## 2. Opcionális: helyi SQL-ellenőrzés (tiszta PostgreSQL)
`supabase/tests/rls_local_check.sql` – ~40 ellenőrzés `SET ROLE authenticated/anon` + `request.jwt.claim.sub` szimulációval, Supabase-stubokkal (`auth.uid()`, `auth.users`, `storage` séma). Előkészítés: üres lokális PostgreSQL-adatbázisban futtasd sorban: `supabase/tests/local_stub.sql`, majd a 0001–0005 migrationöket, végül `supabase/tests/rls_local_check.sql` (psql -d <adatbázis> -f ...). A fájl a tábláit kiüríti – **soha ne futtasd éles adatbázison**.

## 3. Valós Supabase elleni integrációs teszt – `npm run test:integration`
`tests-integration/rls.integration.test.ts` (14 teszt): profil-emelés tiltása, más profilja, más válaszai/munkamenetei (az adminnak is tilos), lezárt munkamenet, duplikáció, nem módosítható válasz, admin RPC atomicitás, kedvencek elkülönítése, Storage-jogok.
- **KÜLÖN teszt-Supabase-projektet használj**, ne az élesét! A teszt két-három ideiglenes felhasználót hoz létre/töröl a service_role kulccsal.
- Futtatás (PowerShell, a kulcsok csak az adott munkamenetben élnek, fájlba nem kerülnek):
```powershell
$env:TEST_SUPABASE_URL = "https://<teszt-projekt>.supabase.co"
$env:TEST_SUPABASE_ANON_KEY = "<teszt anon kulcs>"
$env:TEST_SUPABASE_SERVICE_ROLE_KEY = "<teszt service_role kulcs>"
npm run test:integration
```
- Env nélkül a tesztek **kihagyódnak** (skipped) – ez nem „sikeres lefutás”.
- **Állapot: ez a fájl még nem futott valós Supabase ellen.** Az első futásnál elképzelhető, hogy apró korrekció kell (pl. e-mail-megerősítés beállítása, rate limit).

## 4. Kézi böngészős ellenőrzőlista (még nem lett elvégezve)
Regisztráció/belépés/jelszó-visszaállítás · admin kinevezése SQL-lel · ország/kategória/tananyag felvétele legördülőkkel · kérdés mind a 4 típussal (+ szerkesztés típusváltással, törlés) · képfeltöltés (JPG ok; SVG/3 MB elutasítva; nem-admin nem lát feltöltést) · gyakorlás mind a 3 módban · hálózat megszakítása válasz közben (Újrapróbálás) · lejárt munkamenet · kedvencek (felvétel/eltávolítás/üres állapot) · statisztikák/dashboard valós adaton · mobilnézet (≤390 px) és tablet.

## 5. További parancsok
`npm run typecheck`, `npm run lint`, `npm run build`.


**Phase 1.1.1 megjegyzés:** a `PracticeClient.tsx` komponens maga nincs automatikus tesztelve (nincs DOM-tesztkörnyezet); a kézi ellenőrzőlistához add hozzá: válaszadás közbeni hálózatmegszakítás → hibaüzenet + „Mentés újrapróbálása”; mentetlen válasznál a „Gyakorlás megszakítása” elutasít; lezárási hiba → „Újrapróbálás”; új gyakorlás ugyanazzal az utolsó kérdéssel → a válaszadás működik.
