# Fázisnapló (Phase 0–10)

Formátum fázisonként: elkészült · tesztelve · eredmény · hibák · blokkoló · következő. A tesztszámok a végső futás állapotát tükrözik (docs/TEST_REPORT.md).

## Phase 0 – Audit és stabilizáció
- **Elkészült:** a meglévő v0.2.1 (Next 14, Supabase-kliensből írt gyakorlás, 108 teszt) auditja; git-alapvonal (`58625a0`); architektúra-döntés: szerveroldali BFF (ADR-1).
- **Hibák:** a kliens letöltötte a helyes választ és a böngészőben értékelt (specifikáció-ellenes); tartalom nem volt (üres adatbázis).
- **Blokkoló:** nincs Docker → PGlite és demo fájl-adatbázis a helyi ellenőrzéshez.

## Phase 1 – Alapplatform és prémium UI
- **Elkészült:** sötét, reszponzív app-shell (csoportosított oldalsáv, mobil fiók, skip-link), UI-primitívek, i18n-szótárszerkezet (hu/en), nyitólap, auth-oldalak (e-mail/jelszó, Google, Discord, vendég, jelszó-visszaállítás), jogi piszkozatok, demo/vendég sáv, konfigurációs hibaüzenet.
- **Tesztelve:** build, E2E nyitólap + átirányítás asztali és mobil nézetben, kézi böngészős ellenőrzés.

## Phase 2 – Ország- és tartalommotor
- **Elkészült:** 0007-es séma (státuszok, források, bizonyosság, régiók, lefedettség, Street View mezők); kurált seed (46 ország, ~180 forrásolt kérdés, tananyag, összehasonlítások); `seed.sql` generátor; Street View szolgáltató-adapter (Google + mock).
- **Tesztelve:** PGlite migráció + seed (idempotens), státusz-megkötés.
- **Blokkoló:** valódi Google-kulcs → mock mód; Street View-kérdés mock-ellenőrzéssel nem hagyható jóvá (szándékos).

## Phase 3 – Gyakorlómotor
- **Elkészült:** 8 mód (nyomok, összehasonlító, hibák ismétlése, villám, szabad válasz, régiók, térképes jelölés, Street View), napi kihívás, osztályfeladat; seedelt determinisztikus kör; szerveroldali értékelés; időkorlát, 50/50, magabiztosság, késleltetett visszajelzés; hibajelentés.
- **Tesztelve:** 14 szolgáltatásteszt + E2E vendégkör + kézi kör a böngészőben.

## Phase 4 – Tanulás és összehasonlítás
- **Elkészült:** adaptív választó naplózott indokokkal (ismétlés-kerülés, gyenge ország, összekeverés, nehézség), SRS (7 doboz, tippelt helyes nem léptet), releváns válaszlehetőségek, ajánlások, összehasonlító oldal, tananyagok, kedvencek.
- **Tesztelve:** 30 motorteszt (determinizmus, ≤40% esedékes, ismétlés vs. változatosság).

## Phase 5 – Analitika
- **Elkészült:** áttekintés, 7/30 napos összevetés, nap/hét/hónap trend, kategória/nehézség/mód, kalibráció, országonkénti tudásszint, összekeverési párok, tudástérkép (táblázatos nézettel).
- **Tesztelve:** üres adatnál nincs kitalált szám; statisztika a tárolt válaszokból; 50 000 válasz ~0,5 s.

## Phase 6 – Admin és közösségi tartalom
- **Elkészült:** beküldés (licencengedély, duplikátumszűrés), moderációs sor ellenőrzőlistával, saját jóváhagyás tiltva, jelentések, admin CRUD (országok, régiók, kategóriák, tananyag, képek, összehasonlítás, lefedettség), szerepkezelés, beállítások, auditnapló.
- **Tesztelve:** szolgáltatás- és E2E-teszt (beküldés → jóváhagyás); „vázlat soha nem kerül gyakorlásba”.

## Phase 7 – Oktatás
- **Elkészült:** osztály, meghívókód, feladatkiosztás, tanári eredménytábla, CSV-export (képletinjekció ellen védve), archiválás, tag eltávolítása.
- **Tesztelve:** diák nem látja társait, kívülálló/idegen tanár nem fér hozzá (szolgáltatás + RLS + E2E csatlakozás).

## Phase 8 – Játékosítás
- **Elkészült:** XP (napi plafon, kérdésenként naponta egyszer), szintek, sorozat, 8 jelvény, napi kihívás, opt-in ranglista; mind kikapcsolható (felhasználó és admin).
- **Tesztelve:** motor- és szolgáltatástesztek (pontcsalás-korlát, opt-in).

## Phase 9 – AI tanulási asszisztens
- **Elkészült:** ellenőrzött tudásbázis-keresés; Anthropic-adapter (`claude-opus-5-5`); kulcs nélkül vagy kikapcsolva szabályalapú mód; tény nélkül nincs modellhívás; a forrásolt tény és a modellszöveg külön blokkban.
- **Tesztelve:** kiváltott modellhívóval (valódi API-hívás nélkül).
- **Blokkoló:** `ANTHROPIC_API_KEY` hiányzik → valódi modellválasz nem tesztelt.

## Phase 10 – Kiadásra készség
- **Elkészült:** lint, typecheck, build, 96 egység/szolgáltatás/DB-teszt, 7 E2E; dokumentáció; Vercel-védőháló (nincs csendes demo mód).
- **Blokkoló:** Supabase-projekt, OAuth-alkalmazások, Google Maps billing, Anthropic-kulcs, Vercel/domain – mind felhasználói fiókot igényel. A Next.js 16-os frissítés utólag elkészült (lásd lent).
- **Következő:** docs/CONTINUATION_STATE.md.

## Utólagos lépés – Next.js 16 frissítés (2026-12-09)
- **Elkészült:** Next 14.2 → 16.5, React 18 → 19, Zod 3 → 4, @hookform/resolvers 5, @supabase/ssr legújabb, ESLint 9 (flat config, `eslint .`), Vitest 5 / Vite 8. Aszinkron `cookies()`, `params`, `searchParams`; `middleware.ts` → `proxy.ts`; React 19 lint-szabályok miatt a gyakorló és az oldalsáv effektusai renderelés közbeni állapot-igazításra / aszinkron callbackre írva át; Turbopack gyökér rögzítve, a demo-adatbázis útvonala kizárva a teljes projekt nyomkövetéséből.
- **Tesztelve:** lint ✔, typecheck ✔, build ✔, 96/96 Vitest, 7/7 Playwright (kétszer egymás után), `npm audit` 0.
- **Hiba (teszt):** az E2E vendégkör szabad szöveges kérdésnél nem válaszolt – a teszt most minden kérdéstípust kezel.

## Javítás – ország-adatlap és tananyagok hiba (2026-12-09)
- **Hiba:** az ország-adatlap és a Tananyagok oldal „Váratlan hiba” üzenettel állt le: a szerveroldali `ClueList` függvényt (`onChange`) adott át a kliensoldali kedvenc-gombnak, amit a Next nem enged. A demo E2E nem nyitott meg ilyen oldalt, ezért nem jött elő.
- **Javítás:** `onChange` csak akkor kerül átadásra, ha van kezelő (`components/ClueList.tsx`). Új E2E-teszt vendégként 12 fő oldalt és a kedvenc-gombot ellenőrzi (javítás nélkül elbukik).
- **Google Maps nélkül** a Street View gyakorlási mód nem jelenik meg; a nyitólap 7 módot ír.
- **Tesztelve:** lint ✔, typecheck ✔, build ✔, 96/96 Vitest, 9/9 Playwright; helyben a valódi Supabase-adatbázissal vendégként 16 oldal hiba nélkül.

## Dizájnfrissítés (2026-12-10)
- **Elkészült:** „éjszakai földgömb” arculat: mélykék háttér finom szélességi/hosszúsági ráccsal, neon cián/zöld kiemelés, üveghatású kártyák, Space Grotesk címsorok. Görgetésre üvegessé váló felső sáv neon alsó vonallal és görgetési csíkkal (helyjelzővel és gyors „Új gyakorlás” gombbal), összecsukható oldalsáv-csoportok (a választás megmarad), animált mobilmenü (Esc bezárja), oldalváltási áttűnés, csontváz-betöltő, lenyíló GYIK, görgetésre előtűnő blokkok (tisztán CSS), animált drótváz-földgömb a nyitólapon, „Hogyan működik?” rész, „Első lépések” ellenőrzőlista az áttekintőn. Mozgáscsökkentés-beállításnál minden animáció kikapcsol.
- **Tesztelve:** lint ✔, typecheck ✔, build ✔, 96/96 Vitest, 9/9 Playwright; böngészőben asztali és mobil nézet (nyitólap, bejelentkezés, áttekintő, gyakorlás, mobilmenü), konzolhiba nincs.

## Új felépítés és gyorsítás (2026-12-10)
- **Gyorsítás:** a Supabase-adatbázis Londonban van (AWS eu-west-2), a Vercel alapból Washingtonban futtatott – minden lekérdezés átment az óceánon. `vercel.json`: `regions: ["lhr1"]`. Bejelentkezés-ellenőrzés `getClaims()`-szel (helyi ES256-aláírás-ellenőrzés, nincs Auth-hálózati kör), a felhasználó betöltése kérésenként egyszer (React `cache`), profil + szerepek párhuzamosan, közös táblákra 60 mp-es olvasási gyorsítótár (`lib/server/store/cache.ts`, írásra azonnal érvénytelenít). Helyben mérve (85 ms-os hálózati késleltetéssel): áttekintő ~1750 → ~760 ms, országok ~850 → ~330 ms, gyakorlás ~1000 → ~140 ms.
- **Új keret:** oldalsáv helyett felső menüsor lenyíló menükkel, gyorskereső (Ctrl+K, oldalak és országok), profilmenü; mobilon alsó fülsáv és alulról felcsúszó teljes menü. Új áttekintő (bento-rács: üdvözlés + pontosság-gyűrű, szint/sorozat, első lépések, gyors indítás módonként, ajánlások), új nyitólap (középre zárt cím a nagy földgömb előtt, bejelentkezés nélkül kipróbálható 3 kérdéses mini kvíz, bento funkciórács, idővonal, két hasábos GYIK).
- **Tesztelve:** lint ✔, typecheck ✔, build ✔, 99/99 Vitest (új: gyorsítótár), 9/9 Playwright; böngészőben asztali és mobil nézet.

## Játékos, világos dizájn, Pinó kabala, kampány, világméretű kérdésbank (2026-12-10)
- Világos, játékos téma (Nunito, „3D” gombok alsó szegéllyel), úszó háttérfelhők, téli hóesés (dec–feb, kikapcsolható, reduced-motion esetén nincs).
- Pinó, a térképjelölő kabala (saját SVG): sarokban oldalanként tippet ad; hibás válasznál buborékban mondja a megoldást; kör végén a pontossághoz illő hangulat.
- `/campaign`: 12 egység, országonkénti állomások (≥60%), egységvégi teszt (≥70%); állapot a befejezett körökből (nincs új migráció).
- Kérdésbank: 46 → 98 ország (Street View-lefedett Amerika, Ázsia, Afrika, Óceánia), ~480 kérdés: hívószám/domain/jelzés, közlekedési oldal, meta-jegyek (bollard, oszlop, tábla, felfestés, rendszám, írás) és regionális kérdések (pl. Texas FM-utak, Québec, Dél-Tirol). Saját megfogalmazás; a Plonkit csak „további olvasnivaló” link.
- Képes mód Maps-kulcs nélkül is működik: 12 saját SVG-illusztráció (`public/meta`).

## Plonk It-útmutatók, országlap, saját „Atlasz” arculat, egyszerűbb gyakorlás (2026-12-10)
- `scripts/import-plonkit.mjs`: 122 ország teljes Plonk It-útmutatója (szöveg, a tulajdonos engedélyével, CC BY-NC-SA 4.0, forrásmegjelöléssel) → `lib/guides/data/*.json`.
  Képletöltés csak `PLONKIT_IMAGES=1`-gyel; a Plonk It képei hotlink-védettek (403), ezért most minden tippnél Street View- és Plonk It-hivatkozás jelenik meg.
- Térkép: kattintásra jobbról becsúszó országlap elhomályosított háttérrel (háttérre kattintva / Esc-re bezárul). Tananyagok: országkönyvtár kereséssel; országoldal: teljes útmutató.
- Kérdések: ~2500 (Magyarország 43). Új: „Mi X hívószáma/domainje/jelzése?” és útmutató-alapú „melyik leírás igaz X-re?” kérdések; egyországos körben nincs triviális „melyik ország?” kérdés.
- Gyakorlás: 3 lépéses beállító (mód → országok → kérdésszám), a kérdésszám az elérhetőhöz igazodik, mindig látható indítósáv.
- Menü: 4 közvetlen menüpont + „Több”. Saját arculat: papírszín + topográfiai minta, türkiz/terrakotta, Bricolage Grotesque + Figtree.
- Új funkciók: Tanulókártyák (`/flashcards`), Ország vs. ország (`/versus`).
- `npm run seed:sql` most `supabase/seed-parts/part-XX.sql` részeket is készít (Supabase SQL Editor méretkorlát).
