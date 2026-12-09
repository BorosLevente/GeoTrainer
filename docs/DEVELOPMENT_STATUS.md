> **Elavult (Phase 1.1 állapot).** Az aktuális információ: TEST_REPORT.md és KNOWN_ISSUES.md. Ez a fájl történeti referencia.

# Fejlesztési állapot – Phase 1.1.1 (v0.2.1)

## Phase 1.1.1 – Bugfix & Stability (a gyakorlási munkamenetek mentése)

### Ténylegesen lefuttatva (fejlesztői sandbox, Linux, Node 22)
| Ellenőrzés | Eredmény |
|---|---|
| `npm ci` | ✔ |
| `npm test` | ✔ **108/108** (8 fájl: a korábbi 77 + 31 új) |
| `npm run typecheck` | ✔ hibamentes |
| `npm run lint` | ✔ nincs figyelmeztetés |
| `next build` | ✔ lefordult – **de** csak a Google Fonts repón kívüli ideiglenes mockjával (a sandboxnak nincs internete a fonthoz). Mock nélkül itt elbukik a `Manrope` letöltésén; a te gépeden futtasd újra. |
| Mutációs ellenpróba | ✔ a régi hibák visszaírásakor a tesztek elbuktak (sor törlése hibánál: 17 teszt; „0 érintett sor = siker”: 2 teszt) |

### Kijavított hibák
1. **Elvesző válasz sikertelen mentés után.** Az `abort()` korábban akkor is `reset()`-et hívott, ha a mentés sikertelen volt vagy még folyamatban volt – ez kiürítette a mentésre váró Map-et. Most a `SessionTracker.abortGuard()` ellenőriz: folyamatban lévő mentés (`saving`) vagy mentetlen válasz (`unsaved`) esetén a megszakítás **elutasított** magyar üzenettel, és semmi nem törlődik. A sor csak sikeres mentés után törlődik; újrapróbálás gombbal és idempotens upserttel (nincs duplikáció, elveszett szerverválasz esetén sem).
2. **Beragadó `busy.current`.** A zárolás a kérdésazonosítón maradt, ezért ha az új gyakorlás első kérdése megegyezett az előző utolsó kérdésével, a válaszadás némán blokkolódott; a kivételes útvonalakon (`getUser()` hiba) is beragadhatott. Most a zárolás logikai (nem kérdésazonosítóhoz kötött), kizárólag a „kattintás → sor regisztrálva” szakaszra vonatkozik, és `SessionTracker.submit()` `try/finally`-ja minden kimenetnél feloldja. A „megválaszolt” jelölés munkamenethez kötött, új munkamenetnél (`begin`) minden törlődik. Egy lecserélt munkamenet késői aszinkron eredménye nem írja felül az újat (generációs ellenőrzés).
3. **A munkamenet-lezárás hibakezelése.** (a) Az `abort()` nem ellenőrizte a lezárás eredményét, és hiba esetén is törölt. Most sikertelen lezárásnál a felület **nem** állítja, hogy lezárult, magyar hibát mutat, megtartja a válaszokat, és a megszakítás újrapróbálható. (b) `finishSession`: a Supabase az RLS miatt **hiba nélkül, 0 sor érintésével** is „sikeres” lehet – ezt korábban sikernek vette. Most a frissített sort visszaolvassa; 0 sornál ellenőrzi, hogy a munkamenet tényleg le van-e zárva (már lezárt → rendben, egyébként hiba). (c) Már lezárt munkamenetre nem küld újabb kérést (`already`); dupla kattintás egyetlen kérést indít.
4. **További hibamegelőzés** (`PracticeClient.tsx`): lezárás alatt/után nem küldhető be új válasz (az RLS amúgy sem engedné); az „Új gyakorlás” gomb a lezárás alatt tiltott, sikertelen lezárásnál megerősítést kér; komponens-eltávolításkor (navigáció) a mentetlen sorokra utolsó idempotens mentési kísérlet fut; mounted-védelem a késői `setState` ellen; dupla indítás elleni zár a `start()`-ban; a nem-auth `getUser()` hálózati hiba külön, helyes üzenetet kap; a bejelentkezési hiba nélküli hibaüzenet (pl. hálózat a válaszadáskor) is látszik.

### Módosított / új fájlok
- Új: `lib/practice/tracker.ts` (a korábbi `rows`/`busy` ref-ek kiemelt, javított logikája – React-független, tesztelhető), `tests/session-tracker.test.ts` (31 teszt), `tests/helpers/fake-supabase.ts`.
- Módosított: `components/PracticeClient.tsx`, `lib/practice/persistence.ts` (`finishSession`), `tests/persistence.test.ts` (csak a helyi `fakeDb` kapott `.select()` támogatást; az összes állítás változatlan), `package.json` (verzió 0.2.1), dokumentációk.
- Nem változott: adatbázisséma, migrationök, jogosultságok, dizájn, függőségek.

### Új tesztek (31) – lefedett kötelező esetek
1 sikeres mentés után törlődik a sor · 2 sikertelen mentés után megmarad (+ hálózati kivétel) · 3 újrapróbálható · 4 nincs duplikáció (+ elveszett szerverválasz, párhuzamos dupla újrapróbálás) · 5 `busy` sikeres mentés után visszaáll (+ párhuzamos beküldés elutasítva) · 6 `busy` sikertelen mentés után (+ kivétel, null-eredmény) · 7 új munkamenetnél nincs régi zárolás (+ a régi késői lezárás nem írja felül az újat) · 8 azonos kérdésazonosító két munkamenetben · 9 folyamatban lévő/sikertelen mentés mellett a megszakítás blokkolt · 10 sikertelen lezárás nem sikeres (+ „0 sor” RLS-eset, hálózati kivétel) · 11 sikertelen lezárás újrapróbálható · 12 `finished_at` helyesen frissül, ismételt lezárás nem ír felül (+ dupla lezárási kérés egy kérés).

### Amit NEM ellenőriztünk (Phase 1.1.1)
- **A `PracticeClient.tsx` React-komponens maga nincs automatikus tesztben** (nincs DOM-tesztkörnyezet/`@testing-library` a projektben, új függőséget nem vezettünk be). A mentési/zárolási/lezárási *logika* a `SessionTracker`-ben tesztelt; a komponens csak fordítva, típusellenőrizve és lintelve van. A bekötés (állapot-szinkron, gombok, üzenetek) **böngészőben nem lett kipróbálva**.
- Valódi Supabase: az `upsert(... ignoreDuplicates)` viselkedése, a `.update().…select("id")` és `.maybeSingle()` visszatérési alakja, az RLS tényleges működése a lezárási ellenőrzésnél.
- Navigáció közbeni utolsó mentési kísérlet (`flushPending`) valós böngészőben; a Next.js kliensoldali navigációnál nincs `beforeunload`.
- Ismert korlát: ha a mentés tartósan hibás (pl. lejárt munkamenet), a megszakítás szándékosan nem engedett, a felhasználónak vagy sikerül menteni, vagy elhagyja az oldalt (bezáráskor böngészőfigyelmeztetés van; oldalon belüli navigációnál csak a fenti utolsó mentési kísérlet véd).

### Következő lépések
1. Kézi böngészős próba (alább) és a talált hibák javítása; PowerShell-ellenőrzések a saját gépen.
2. Valós Supabase-ellenőrzés (`test:integration` teszt-projekten), különösen a `finishSession` és az `ignoreDuplicates` viselkedése.
3. Opcionális: a mentetlen válaszok `sessionStorage`-ben való tükrözése és helyreállítása (navigáció/újratöltés elleni védelem), kifejezett „elvetés” gomb tartós hiba esetére – ez UX-döntést igényel.
4. Komponens-szintű teszt (jsdom + Testing Library) vagy Playwright E2E a gyakorlás folyamatára.

---

# Korábbi állapot – Phase 1.1 (v0.2.0)

## Ténylegesen ellenőrizve (fejlesztői sandbox, Linux, Node + PostgreSQL 16)
| Ellenőrzés | Eredmény |
|---|---|
| `npm install` | ✔ |
| `npm test` | ✔ 77/77 (7 fájl) |
| Mutációs ellenpróba (4 régi hiba visszaírása) | ✔ mindegyiket kimutatták a tesztek |
| `npm run typecheck` (`tsc --noEmit`) | ✔ hibamentes |
| `npm run lint` | ✔ nincs figyelmeztetés |
| `next build` | ✔ lefordult, de a Google Fonts a sandboxból nem elérhető, ezért ideiglenes, a repón kívüli font-mockkal futott (`NEXT_FONT_GOOGLE_MOCKED_RESPONSES`). A kiadott kód Manrope-ot használ; normál internettel a build mock nélkül is mennie kell. **A te gépeden futtasd újra.** |
| 0001–0005 migration helyi PostgreSQL 16-on (Supabase-stubokkal) | ✔ hibátlanul lefutott; 0004 és 0005 kétszer is |
| `supabase/tests/rls_local_check.sql` (~40 ellenőrzés, szerepkör-szimulációval) | ✔ minden PASS, kétszer futtatva |

## NEM ellenőrizve
- **Valódi Supabase-projekt**: a migrationök ott való lefutása, az Auth `handle_new_user` trigger, a Storage-policyk, a PostgREST/RPC hívások (`sb.rpc("admin_save_question", { p })`), `upsert(... ignoreDuplicates)` viselkedése.
- `tests-integration/` (14 teszt) – megírva, de soha nem futott.
- **Böngészős működés és mobil megjelenés**: a UI-t senki nem nyitotta meg; a komponensek csak fordítva és lintelve vannak. Valószínű az első kézi próbán apró hibák/finomítások.
- Képfeltöltés végpontól végpontig.
- `next build` mock nélkül.
- Supabase CLI-s migrációfuttatás.

## Javított hibák (Phase 1 → 1.1)
1. `profiles_update_own` önmagára hivatkozó (rekurzív) szabálya → oszlopjog + egyszerű policy + védő trigger.
2. Az admin korábban a `profiles` táblára „for all” jogot kapott (kliensről szerepet adhatott) → megszüntetve.
3. `anon` és túl tág táblajogok → visszavonva.
4. Az `attempts` korábban lezárt munkamenetbe is írható volt; irreális `time_ms` is → megszorítva.
5. Admin ország-mentés: az üres forrás URL-t (null) a zod-séma elutasította → séma javítva.
6. Válaszmentési hiba csak szöveges üzenetként jelent meg, a UI mégis továbblépett, a nyers DB-hiba látszott → mentési állapotgép, blokkolt továbblépés, magyar hibák, újrapróbálás, nyers hiba nem látszik.
7. A mentés `getUser()` hívása/`t0` időmérés következetlen volt → a válaszidő a kattintás pillanatában, `performance.now()`-val mérve.
8. Dupla kattintás/újrapróbálás duplikáció-védelem (+ DB unique).
9. `finished_at` hibája észrevétlen volt → látható állapot és újrapróbálás; csak nyitott munkamenetet zár.
10. A többországos kérdés az első országhoz lett sorolva (mentéskor és statisztikában) → `expected_country_id` null; a statisztika a kérdés ország-kapcsolataiból számol, külön összehasonlító csoport.
11. „Gyakorlási alkalmak” üres munkameneteket is számolt → csak mentett választ tartalmazók.
12. Admin: UUID-k kézi megadása, nyers hibák, `window.confirm` → legördülők, Notice, inline megerősítés.

## Új funkciók
Kérdésszerkesztő (atomi RPC), képfeltöltés, kedvencek, hibaoldalak, Notice komponens, szerveroldali admin-ellenőrzés, kiterjesztett tesztek, SECURITY/SUPABASE_SETUP/TESTING dokumentumok.

## Manuális teendők a felhasználónak
1. Migrationök futtatása (0004, 0005) a Supabase-projekten, a kimenet ellenőrzése (különösen a Storage-policy NOTICE).
2. `.env.local` kitöltése; Auth URL-ek beállítása.
3. Admin kinevezése SQL-lel.
4. `npm run build` helyi futtatása; kézi böngészős ellenőrzőlista (`TESTING.md` 4. pont).
5. Teszt-projekten `npm run test:integration`.

## Phase 2 előtt
- Valós Supabase-ellenőrzés lezárása (fenti pontok), hibák javítása.
- Országadatok importja ellenőrzött forrásból (ISO 3166 + kontinens, forrás/licenc).
- Plonkit: felhasználási feltételek és képlicencek ellenőrzése, jogi/engedélyezési döntés; ne kerüld meg a hozzáférési korlátozásokat, ne tömegmásolj.
- Kérdés-archiválás törlés helyett (válaszok megőrzése); lapozás az admin listákban; árva képek takarítása; privát bucket + signed URL, ha kell.
- Szerepkezelő admin felület (ha szükséges), szerveroldali audit-napló.
- E2E tesztek (Playwright) a kritikus folyamatokra.

## Phase 2 – javasolt lépések
Plonkit-importer (előbb engedély/licenc), tartalom-lektorálási munkafolyamat, ismétléses tanulás (spaced repetition), tanár–diák megosztott nézet **kifejezett hozzájárulással** (jelenleg szándékosan nincs).
