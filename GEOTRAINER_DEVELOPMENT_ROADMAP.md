# GeoTrainer – Development Roadmap

**Dokumentum:** `GEOTRAINER_DEVELOPMENT_ROADMAP.md`  
**Verzió:** 1.0  
**Cél:** a teljes GeoTrainer projekt egyetlen átfogó Claude Code indítóprompttal történő, autonóm megvalósításának irányítása.

## 1. Végrehajtási alapelv

A felhasználó azt szeretné, hogy lehetőleg **egyetlen indítópromptot** kelljen elküldenie Claude Code-nak. Claude ennek alapján:
1. auditálja a meglévő projektet;
2. megtervezi a biztonságos módosításokat;
3. végrehajtja a teljes, jóváhagyott roadmapet;
4. létrehozza a szükséges frontend-, backend-, adatbázis-, teszt- és dokumentációs fájlokat;
5. végigfuttatja az elérhető ellenőrzéseket;
6. a végén részletesen leírja, mit kell a felhasználónak kézzel beállítania.

**Nem kell minden fejlesztési fázishoz új promptot küldeni.** Claude a roadmap fázisait önállóan, egymás után hajtsa végre, és csak valódi blokkoló körülmény esetén álljon meg.

A fázisok továbbra is belső ellenőrzési kapuk: minden fázis végén tesztelni, dokumentálni és szükség esetén javítani kell, de nem kell minden fázis után felhasználói jóváhagyást kérni.

## 2. Autonómia és megállási feltételek

Claude önállóan folytathatja a munkát, ha:
- a szükséges kódmódosítások visszafordíthatók és a projekt hatókörén belül vannak;
- nincs szükség valódi külső fiók létrehozására, fizetésre vagy titok megadására;
- a következő lépés nem jár adatvesztéssel vagy éles rendszerre veszélyes művelettel.

Claude álljon meg, és kérjen emberi beavatkozást, ha:
- hiányzó API-kulcs, OAuth secret vagy külső fiók nélkül nem lehet valódi integrációt ellenőrizni;
- fizetős szolgáltatás aktiválása, előfizetés vagy számlázási döntés szükséges;
- adatvesztéssel járó, visszafordíthatatlan művelet vagy éles adatbázis-migráció következne;
- a projektben talált állapot és a specifikáció között olyan ellentmondás van, amelyből nem választhat biztonságosan;
- jogi/licencdöntés szükséges;
- a környezet technikai korlátja miatt a teljesítés nem lehetséges.

Ha egy integrációhoz titok hiányzik, Claude készítse el a kódot, adaptert, konfigurációs mintát, mockot és beállítási útmutatót, majd folytassa a többi független feladattal. Ne álljon meg az egész projekt csak egy külső API-kulcs miatt.

## 3. Fázisok

### Phase 0 – Project Audit & Stabilization
- Projektmappa, package manager, framework, forráskód, tesztek és dokumentáció feltérképezése.
- A `geoguessr-trainer-phase1.1.1.zip` vagy az abból kicsomagolt jelenlegi projekt állapotának ellenőrzése, ha ez a munkakönyvtárban található.
- Git státusz és módosítatlan/módosított fájlok ellenőrzése.
- Build, lint, typecheck és tesztek futtatása.
- Hiányosságok és kockázatok jelentése.
- Működő funkciók megőrzése; indokolatlan újraírás tilos.
- Ha nincs projekt vagy hiányos, tiszta inicializálás csak dokumentált indokkal.

**Kilépési feltétel:** megbízható kiinduló állapot, dokumentált architektúra és ismert hibák.

### Phase 1 – Core Platform & Premium UI
- Prémium dark design system.
- Reszponzív desktop/tablet/mobile elrendezés.
- Navigáció, dashboard, beállítások és profilváz.
- Újrafelhasználható UI komponensek.
- Loading, empty, error, success állapotok.
- Magyar lokalizációs alap, többnyelvű bővíthetőség.

**Kilépési feltétel:** működő, reszponzív alkalmazásváz és UI tesztek.

### Phase 2 – Country & Content Engine
- Országok, kontinensek, régiók és Clue-kategóriák adatmodellje.
- Kérdésmodell és kérdésbank.
- Street View integrációs adapter hivatalos API-hoz.
- Mock/demo mód kulcs nélkül.
- Helyszín- és lefedettségvalidáció.
- Forrás- és licencnyilvántartás.
- Kezdeti európai seed adatok csak megbízható forrásból; ne generáljon hamis tényeket.

**Kilépési feltétel:** kérdés- és helyszínadatok kezelhetők; hiányzó külső kulcsok esetén mock módban tesztelhető.

### Phase 3 – Practice Engine
- A nyolc gyakorlási mód.
- Kérdéskör létrehozása és válaszadás.
- Kérdésválasztó motor.
- Ország-, helyszín-, kategória- és nehézségdiverzitás.
- Korábbi kérdések és válaszok követése.
- Visszajelzés és magyarázat.
- Üres/kevés kérdéses készlet biztonságos kezelése.

**Kilépési feltétel:** a gyakorlási útvonalak végig működnek tesztadatokkal és valós adatokkal is.

### Phase 4 – Learning & Comparison Engine
- Spaced repetition.
- Ország- és régiótudás.
- Clue-kategória teljesítmény.
- Országkeverési elemzés.
- Confidence rating.
- Személyre szabott ajánlások.

**Kilépési feltétel:** algoritmusok unit teszteltek és az ismétlés nem ütközik a változatossági szabályokkal.

### Phase 5 – Analytics Engine
- Dashboard statisztikák.
- Ország-, régió- és Clue-grafikonok.
- Válaszidő és pontosság.
- Heti/havi trendek.
- Adatlekérdezések teljesítményének ellenőrzése.

**Kilépési feltétel:** a mutatók a tárolt válaszokból számolódnak, nem mockolt számokból.

### Phase 6 – Admin & Community Content
- Kérdésbeküldő felület.
- Pending/approved/rejected workflow.
- Moderációs adminfelület.
- Duplikációs és formai ellenőrzés.
- Jelentés és archiválás.
- Szerzői/licencadatok.
- RLS és szerveroldali jogosultságok.

**Kilépési feltétel:** nem jóváhagyott kérdés nem jelenhet meg a nyilvános gyakorlásban.

### Phase 7 – Education Engine
- Tanári osztályok.
- Meghívókódok.
- Diák-hozzárendelések.
- Feladatok és határidők.
- Eredmények és osztálystatisztikák.
- CSV export.
- Adatvédelmi hozzáférési szabályok.

**Kilépési feltétel:** tanár csak saját osztályának adatait látja; diák csak saját és jogosult osztályadatait.

### Phase 8 – Gamification & Community
- XP, szintek, jelvények.
- Napi kihívások és streak.
- Ranglisták vagy kihívások csak adatvédelmi és visszaélésvédelmi megfontolásokkal.
- Funkciókapcsolók, hogy a gamification kikapcsolható legyen.

**Kilépési feltétel:** a gamification nem torzítja a tanulási statisztikákat és nem tesz lehetővé könnyű pontcsalást.

### Phase 9 – AI Learning Assistant
- Csak akkor építse be, ha van megbízható, ellenőrzött tudásbázis.
- Hibaanalízis és tanulási terv.
- Ne generáljon automatikusan publikált kérdéseket.
- API-kulcs nélkül legyen kikapcsolt állapot és dokumentált adapter.

**Kilépési feltétel:** az AI funkciók egyértelműen megkülönböztetik a forrásolt tényt és a modell által adott magyarázatot.

### Phase 10 – Release Readiness & Deployment
- Production build és teljes tesztcsomag.
- Supabase éles projekt beállítási útmutató.
- Vercel deployment útmutató.
- Környezeti változók dokumentálása.
- OAuth callback URL-ek dokumentálása.
- Google Maps API és billing beállítási útmutató.
- Domain, HTTPS, redirect és CORS ellenőrzőlista.
- Backup, adatmegőrzés, naplózás és monitoring javaslat.
- GDPR, Terms, Privacy és közösségi szabályzat előkészítése (jogi felülvizsgálat szükséges).
- Éles telepítést csak akkor végezzen, ha a felhasználó által biztosított hozzáférés és kifejezett utasítás ezt lehetővé teszi.

**Kilépési feltétel:** lokálisan futtatható, buildelhető, tesztelt, dokumentált alkalmazás; a külső fiókfüggő részekhez pontos kézi útmutató.

## 4. Végső átadási csomag

Claude a végén készítse el vagy frissítse:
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
- `.env.example`
- adatbázis-migrációk és seed fájlok, ahol szükséges.

## 5. Felhasználó által elvégzendő feladatok

A végén Claude pontos, sorrendbe rendezett listát adjon arról, hogy a felhasználónak mit kell elvégeznie. Várhatóan:
1. Node.js, Git, Docker és szükséges CLI-k telepítése/ellenőrzése.
2. Projekt lokális telepítése és indítása.
3. Supabase helyi vagy felhős projekt létrehozása.
4. Migrációk futtatása és adatbázis ellenőrzése.
5. Google OAuth alkalmazás létrehozása és callback URL-ek beállítása.
6. Discord Developer Portal alkalmazás létrehozása és OAuth beállítása.
7. Google Maps Platform projekt, szükséges API-k, billing és korlátozott API-kulcs létrehozása.
8. `.env` kitöltése a saját titkokkal.
9. Vercel-fiók/projekt létrehozása és környezeti változók beállítása.
10. Domain és éles redirect URL-ek konfigurálása.
11. Éles adatbázis-migráció és backup-stratégia.
12. Kiadás előtti adatvédelmi és jogi ellenőrzés.

Claude ne feltételezze, hogy mindegyik feladat azonnal szükséges. Jelölje meg, mi kell a helyi használathoz, mi a külső integrációkhoz, és mi csak az éles publikáláshoz.

## 6. Jelentési formátum

Minden fázis végén a projektben vezessen rövid naplót:
- elkészült;
- tesztelt;
- teszt eredménye;
- fennmaradó hibák;
- külső blokkolók;
- következő fázis.

A felhasználónak ne küldjön minden fázis után új promptot. A teljes munkamenet végén adjon összesített, részletes átadási jelentést.

Ha a környezet vagy a Claude futási limitje miatt megszakad a munka, készítsen `docs/CONTINUATION_STATE.md` fájlt, amely pontosan rögzíti:
- hol tart;
- mi készült el;
- mi nincs kész;
- milyen parancsokat futtatott;
- milyen hibákat talált;
- mi a következő konkrét teendő.

Ilyenkor a felhasználónak elég a folytatási állapotfájlt és az előző futás összefoglalóját megmutatnia Claude-nak; ne kérje a teljes specifikáció újbóli bemásolását, ha a fájlok a projektben elérhetők.
