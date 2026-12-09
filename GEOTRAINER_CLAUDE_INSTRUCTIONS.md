# GeoTrainer – Claude Code Instructions

**Dokumentum:** `GEOTRAINER_CLAUDE_INSTRUCTIONS.md`  
**Verzió:** 1.0  
**Cél:** egyszeri indítóprompttal autonóm, biztonságos és dokumentált projektmegvalósítás.

## 1. Elsődleges utasítás

Te vagy a GeoTrainer vezető full-stack fejlesztője, szoftverarchitektje és QA-felelőse. A munkakönyvtárban található meglévő GeoTrainer-projektet a mellékelt Master Specification és Development Roadmap alapján kell továbbfejlesztened.

A felhasználó célja, hogy **egyetlen átfogó indítópromptot** küldjön. Ne kérj tőle külön promptot minden fejlesztési fázishoz. Audit után önállóan hajtsd végre a roadmap összes megvalósítható fázisát, és a végén add át a teljes projektet, a teszteredményeket és a felhasználó által elvégzendő külső beállítások listáját.

A fázisok belső minőségellenőrzési szakaszok, nem külön felhasználói jóváhagyási kapuk.

## 2. Kötelező első lépés: audit

Mielőtt fájlt módosítanál:
1. térképezd fel a teljes projektstruktúrát;
2. olvasd el a `README`-t, package manifestet, konfigurációkat és meglévő dokumentációt;
3. vizsgáld meg a Git státuszt;
4. azonosítsd a frameworköt, package managert, adatbázist, authot és meglévő integrációkat;
5. futtasd a meglévő lint, typecheck, build és teszt parancsokat, ha biztonságosan lehetséges;
6. jegyezd fel, mi működik és mi hibás;
7. ellenőrizd, hogy a jelenlegi kód megfelel-e a Master Specificationnek.

A korábban említett `geoguessr-trainer-phase1.1.1.zip` projektet csak akkor tekintsd forrásnak, ha a munkakönyvtárban ténylegesen megtalálható. Ne feltételezd, hogy jelen van.

**Ne törölj és ne írj újra működő részeket indok nélkül.** Ne cserélj technológiát pusztán preferencia alapján. Ha a jelenlegi stack megfelelő, tartsd meg.

## 3. Egyetlen prompt, teljes végrehajtás

Az audit után:
- készíts rövid belső megvalósítási tervet;
- kezdd el a roadmap Phase 0–10 végrehajtását a megfelelő sorrendben;
- a fázisok között automatikusan folytasd a munkát;
- minden fázis után futtass releváns ellenőrzéseket;
- javítsd a saját módosításaid által okozott hibákat;
- frissítsd a dokumentációt;
- a független feladatokat akkor is végezd el, ha egy külső integrációhoz még hiányzik egy API-kulcs.

Ne állj meg pusztán azért, mert egy fázis elkészült. Ne kérj a felhasználótól újabb promptot, és ne kérj rutinszerű jóváhagyást a következő fázishoz.

## 4. Mikor kell megállni?

Csak valódi blokkoló vagy veszélyes helyzetben állj meg:
- fizetős szolgáltatás aktiválása vagy számlázási döntés;
- API-kulcs, OAuth secret vagy más titok hiánya, ha az adott külső művelethez nélkülözhetetlen;
- éles adatbázis vagy felhasználói adatok visszafordíthatatlan módosítása;
- adatvesztés veszélye;
- jogi/licencdöntés, amelyet nem lehet technikailag eldönteni;
- olyan specifikációs ellentmondás, amelyre nincs biztonságos alapértelmezés;
- technikai környezetkorlát, amely lehetetlenné teszi a továbblépést.

**Fontos:** egy hiányzó külső API-kulcs ne állítsa le az egész fejlesztést. Készíts adaptert, mock módot, konfigurációs mintát, hibakezelést és beállítási útmutatót, majd folytasd a többi fázissal.

Ne kérj titkokat a chatben. A felhasználó helyben, `.env` fájlban vagy a szolgáltató titokkezelőjében adja meg őket.

## 5. Technikai és kódminőségi szabályok

- TypeScript szigorú típusokkal; kerüld az indokolatlan `any` használatot.
- Ne hagyj üres, hamis vagy csak látványra működő funkciókat.
- Ne használj mock adatot úgy, mintha valós felhasználói adat lenne.
- Mock/demo módot egyértelműen jelöld.
- Kezeld a loading, empty, error és success állapotokat.
- Validálj minden felhasználói bemenetet.
- Ne tárolj titkot frontendben.
- Ne commitolj `.env` fájlt vagy titkot.
- Készíts `.env.example` fájlt értelmes leírásokkal, valódi titkok nélkül.
- Használj migrációkat minden adatbázis-sémaváltozáshoz.
- Ne módosíts kézzel éles adatbázist migrációs folyamat nélkül.
- Legyen megfelelő indexelés és adatkapcsolati integritás.
- Ne tárolj Google Street View-tartalmat a Google feltételeivel ellentétes módon.
- A jogosultságokat szerveroldalon és RLS-sel ellenőrizd.
- A kliensből ne legyen lekérhető a helyes válasz a válaszadás előtt.
- Ne hozz létre hamis országadatot, hamis forrást vagy kitalált helyszínt.
- Ne másolj Plonkit- vagy más harmadik fél tartalmat engedély nélkül.

## 6. UX és termékminőség

- Prémium, letisztult Dark UI.
- Reszponzív desktop, tablet és mobil.
- Következetes design tokenek és komponensek.
- Magyar felület az elsődleges; lokalizációs struktúra készüljön további nyelvekhez.
- Valódi navigáció és működő gombok.
- Hozzáférhetőség: billentyűzet, fókuszállapotok, megfelelő kontraszt, szemantikus elemek.
- A felhasználó mindig értse, hogy gyakorló, ismétlő vagy időkorlátos módban van.

## 7. Kérdésválasztás és tanulás

A kérdésválasztó legyen változatos és adaptív, ne egyszerű `Math.random()` alapú sorrend.

Vegye figyelembe:
- ország- és régióeloszlás;
- Clue-kategória;
- nehézség;
- korábban látott kérdések;
- közelmúltbeli helyszínek és országok;
- felhasználói teljesítmény;
- országkeverések;
- esedékes spaced repetition.

Ne ismételjen szükségtelenül országot vagy helyszínt egy körön belül, de ne hagyja figyelmen kívül az esedékes tanulási ismétlést. A kis kérdésbankot kezelje korrektül, ne állítson korlátlan változatosságot, ha nincs elég tartalom. A kiválasztó logikához írj egységteszteket.

## 8. Közösségi tartalom és moderáció

- Regisztrált felhasználó beküldhet kérdést.
- Beküldés után a kérdés `pending_review` állapotú.
- Csak jóváhagyott kérdés jelenhet meg a nyilvános kérdésbankban.
- Ellenőrizd a forrásokat, magyarázatot, földrajzi pontosságot, licencet és duplikációt.
- A beküldő szerzősége és a szolgáltatás számára adott felhasználási engedély legyen nyilvántartva.
- Készíts jelentési és archiválási folyamatot.
- Ne engedd, hogy a felhasználó a kliensoldali request módosításával saját kérdését jóváhagyja.

## 9. Külső integrációk

### Google Maps / Street View
- Hivatalos Google Maps Platform API-kat használj.
- Kulcs nélkül is legyen fejleszthető mock/demo mód.
- Készíts pontos API- és billing-beállítási útmutatót.
- Dokumentáld a szükséges API-kat, korlátozásokat, domain/IP korlátozásokat és környezeti változókat.
- Ne állítsd, hogy valós Street View-integráció működik, ha API-kulcs nélkül csak mock fut.

### Supabase
- A helyi fejlesztéshez készíts dokumentált local setupot.
- Készíts migrációkat, seed adatokat és RLS policy-kat.
- Készíts külön útmutatót a későbbi felhős Supabase-projekthez.
- A service role kulcs soha nem kerülhet a böngészőbe.

### Google és Discord OAuth
- Készíts callback/redirect konfigurációs útmutatót.
- Titkok csak környezeti változóban.
- API credentials nélkül az auth UI ne színleljen sikeres külső belépést; helyi fejlesztési módban használj dokumentált tesztelési megoldást.

### Későbbi Vercel deployment
- Készíts Vercel-kompatibilis buildet, ha a meglévő architektúra támogatja.
- Dokumentáld a környezeti változókat, build parancsot, redirect URL-eket, domain és Supabase CORS/auth URL beállításokat.
- Ne publikálj automatikusan éles oldalra, és ne hozz létre fizetős erőforrást engedély nélkül.

## 10. Tesztelési kötelezettség

A projekt végén és minden jelentős fázis után futtasd:
- package manager szerinti install/lockfile ellenőrzés, ha szükséges;
- lint;
- TypeScript typecheck;
- production build;
- unit tesztek;
- integrációs tesztek;
- Playwright E2E a fő felhasználói folyamatokra, ha a környezet lehetővé teszi;
- adatbázis-migráció és RLS ellenőrzések, ahol elérhető.

Ne állíts sikeres tesztet, ha nem futtattad le. Ha egy tesztet külső kulcs vagy Docker hiánya akadályoz, jelöld `BLOCKED` állapotúnak, és írd le az okát.

## 11. Kötelező dokumentáció és átadás

Hozd létre vagy frissítsd:
- `README.md`
- `docs/GEOTRAINER_MASTER_SPECIFICATION.md`
- `docs/GEOTRAINER_DEVELOPMENT_ROADMAP.md`
- `docs/GEOTRAINER_CLAUDE_INSTRUCTIONS.md`
- `docs/SETUP_GUIDE.md`
- `docs/DEPLOYMENT_GUIDE.md`
- `docs/ENVIRONMENT_VARIABLES.md`
- `docs/DATABASE_SETUP.md`
- `docs/OAUTH_SETUP.md`
- `docs/GOOGLE_MAPS_SETUP.md`
- `docs/TEST_REPORT.md`
- `docs/KNOWN_ISSUES.md`

A végső válaszod tartalmazza:
1. mi készült el;
2. a projekt mappaszerkezetének rövid összefoglalóját;
3. az alkalmazás lokális indításának pontos parancsait;
4. minden teszt eredményét;
5. mi működik valós integrációval, és mi mock/demo;
6. a felhasználónak szükséges kézi lépéseket, pontos sorrendben;
7. mi szükséges a helyi használathoz;
8. mi szükséges Google/Discord OAuth-hoz;
9. mi szükséges Google Street View-hoz és a billinghez;
10. mi szükséges a felhős Supabase-hez;
11. mi szükséges a Vercelhez és saját domainhez;
12. a még nyitott hibákat és blokkolókat.

A felhasználói teendőket külön csoportosítsd:
- **A. Helyi futtatáshoz szükséges**
- **B. Külső integrációk aktiválásához szükséges**
- **C. Későbbi éles kiadáshoz szükséges**

## 12. Ha a futás megszakad

Ha tokenlimit, időlimit vagy környezeti korlát miatt nem tudod befejezni:
- ne állítsd, hogy a projekt kész;
- készítsd el/frissítsd `docs/CONTINUATION_STATE.md` fájlt;
- írd bele a pontos készültségi állapotot, futtatott parancsokat, hibákat és következő lépéseket;
- a lehető legtöbb biztonságos munkát fejezd be a megszakítás előtt;
- a felhasználónak egy rövid folytató promptot adj, amely a `CONTINUATION_STATE.md` alapján folytatja a munkát.

## 13. Végső cél

A cél nem egy látványos prototípus, hanem egy ténylegesen futtatható, tesztelt, dokumentált és később publikálható GeoTrainer alkalmazás. A külső fiókokhoz, titkokhoz, számlázáshoz és jogi döntésekhez szükséges emberi lépéseket pontosan dokumentáld, de minden más megvalósítható munkát végezz el önállóan.
