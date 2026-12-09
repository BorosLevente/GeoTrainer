# GeoTrainer – Master Specification

**Dokumentum:** `GEOTRAINER_MASTER_SPECIFICATION.md`  
**Verzió:** 1.0  
**Állapot:** Jóváhagyott termék- és műszaki alapspecifikáció  
**Projekt:** GeoTrainer

---

## 1. Termékvízió

A GeoTrainer egy prémium minőségű, interaktív földrajzi tanulóplatform, amely elsősorban a GeoGuessr játékhoz szükséges ország-, régió- és helyszínfelismerési készségeket fejleszti.

Nem egyszerű kvízoldal. A rendszer célja, hogy:
- változatos, ellenőrzött feladatokkal tanítsa a földrajzi jellegzetességeket;
- felismerje a felhasználó gyenge pontjait és gyakori országkeveréseit;
- személyre szabott ismétlést és gyakorlási ajánlásokat biztosítson;
- Street View-alapú, valós helyszíneken alapuló feladatokat kínáljon, ahol a szolgáltatási és licencfeltételek ezt lehetővé teszik;
- később globális, többnyelvű és opcionális oktatási platformmá bővíthető legyen.

**Termékstratégia:** personal-first, de már az első verzióban olyan architektúrával, amely később többfelhasználós, nyilvános szolgáltatássá alakítható.

## 2. Végleges termékdöntések

| Terület | Döntés |
|---|---|
| Terméknév | GeoTrainer |
| Elsődleges induló felhasználás | Saját használat, később globális |
| Képi/helyszínmegjelenítés | Google Street View hivatalos API-integrációval |
| Földrajzi bevezetés | Fokozatos: Európa, majd további kontinensek |
| Bejelentkezés | E-mail/jelszó, Google, Discord; további szolgáltatók később |
| Első fejlesztési környezet | Helyi fejlesztés |
| Kérdésbeküldés | Közösségi beküldés, kötelező moderációval |
| Kezdő felületi nyelv | Magyar |
| Későbbi nyelvek | Angol, német és további nyelvek |
| UI | Prémium Dark UI, reszponzív |
| Kérdésgenerálás | Ellenőrzött, kurált kérdésbank |
| Térképes funkciók | Interaktív világtérkép és térképes kvízek |
| Oktatási modul | Opcionális tanár–diák funkció |
| Plonkit | Csak megfelelő licenc/engedély mellett; jogosulatlan másolás vagy scraping tilos |

## 3. Célfelhasználók és szerepkörök

A rendszer támogassa az alábbi szerepköröket:
- **Guest:** regisztráció nélküli gyakorlás, korlátozott vagy helyi munkamenet-adatokkal.
- **User:** saját profil, előrehaladás, statisztikák, mentett beállítások.
- **Teacher:** osztályok, saját kérdéssorok és kiosztott feladatok kezelése.
- **Student:** tanári osztályhoz csatlakozás és feladatok teljesítése.
- **Admin:** felhasználók, tartalom, moderáció és rendszerbeállítások kezelése.
- **Moderator (későbbi opcionális szerep):** korlátozott tartalommoderáció, admin által kiosztott jogosultságokkal.

A Teacher és Student szerep ne legyen szükségszerűen kizárólagos; egy fiók több jogosultságot is kaphat. A jogosultságok szerveroldalon legyenek ellenőrizve, ne csak a frontend elrejtett menüpontjaira támaszkodjanak.

## 4. Gyakorlási módok

A platform nyolc gyakorlási módot tartalmazzon:

1. **Képes országfelismerés:** Street View-helyszín alapján ország kiválasztása.
2. **Országok összehasonlítása:** hasonló országok közötti különbségek felismerése.
3. **Clue-felismerés:** egy vagy több jellegzetességből következtetés az országra.
4. **Hibás kérdések ismétlése:** korábban elrontott kérdések célzott gyakorlása.
5. **Villámkérdések:** időkorlátos, gyors felismerési feladatok.
6. **Szabad válasz:** az ország/régió nevének begépelése.
7. **Régiófelismerés:** országon belüli régió, tartomány vagy földrajzi terület azonosítása.
8. **Térképes kérdések:** ország vagy régió megjelölése interaktív térképen.

Minden mód támogassa – ahol értelmezhető – az ország/országcsoport, kontinens, régió, nehézség, kérdésszám, időkorlát, segítség és visszajelzési mód beállítását.

## 5. Kérdésbank és tartalommodell

A kérdésbank legyen részletes, bővíthető és minőségbiztosított. Egy kérdés legalább az alábbi mezőket vagy ezeknek megfelelő relációkat tartalmazza:
- egyedi ID és verzió;
- kérdéstípus és kérdésszöveg;
- helyes ország és opcionális régió;
- Clue-kategória és másodlagos címkék;
- nehézségi szint;
- Street View-helyszín vagy más engedélyezett médiahivatkozás;
- válaszlehetőségek, ahol releváns;
- helyes válasz szerveroldali tárolása;
- részletes magyarázat;
- hibás válaszokhoz kapcsolódó magyarázatok, ha hasznosak;
- ellenőrizhető források;
- média- és felhasználási licencadatok;
- beküldő, ellenőrző és jóváhagyó;
- státusz: draft, pending_review, approved, rejected, archived;
- létrehozás, módosítás és felülvizsgálat időpontja.

### 5.1. Clue-kategóriák

A kérdésbank fedje le többek között:
- útburkolat és útminőség;
- útjelző táblák és útmenti jelzések;
- útoszlopok, kilométerkövek és korlátok;
- rendszámok és járművek;
- közlekedési szabályok és útburkolati jelek;
- villanyoszlopok, vezetékek és közmű-infrastruktúra;
- építészet és településkép;
- növényzet, mezőgazdaság és természet;
- domborzat, éghajlati és tájképi jellegzetességek;
- nyelv, írásrendszer és feliratok;
- kamera- és Street View-specifikus jellegzetességek;
- regionális sajátosságok.

Egy ország felismerését ne tanítsa a rendszer kizárólag egyetlen, könnyen félrevezető jel alapján. A kérdések legyenek egyértelműek, több forrással ellenőrizhetők, és különböztessék meg a biztos tényt a valószínűsítő támponttól.

### 5.2. Kérdésminőség

Nyilvános kérdés csak akkor legyen jóváhagyható, ha:
- a helyes válasz ellenőrzött;
- a kérdés egyértelmű;
- a magyarázat oktatási értéket ad;
- a források megfelelőek;
- a kép/helyszín felhasználása jogszerű;
- nincs ismert duplikáció vagy lényegében azonos kérdés;
- a nehézség és a címkék indokoltak.

## 6. Változatos és adaptív kérdéskiválasztás

**Kiemelt követelmény:** a felhasználók ne kapják újra és újra ugyanazokat az országokat, helyszíneket vagy kérdésmintákat.

A kiválasztás ne legyen sem teljesen véletlenszerű, sem mereven ismétlődő. A motor vegye figyelembe:
1. az aktuális gyakorlási kör ország- és kategóriaeloszlását;
2. a felhasználó közelmúltbeli kérdéseit és helyszíneit;
3. a korábban látott kérdések számát és utolsó megjelenését;
4. az országonkénti és Clue-kategóriánkénti teljesítményt;
5. a gyakori országkeveréseket;
6. a nehézségi szintet és a felhasználó aktuális tudásszintjét;
7. az esedékes spaced-repetition ismétléseket;
8. a még nem látott, jóváhagyott és elérhető kérdések mennyiségét.

### 6.1. Kiválasztási szabályok
- Egy körön belül lehetőleg ne ismétlődjön ország, amennyiben a kiválasztott készlet mérete ezt lehetővé teszi.
- Kerülje az egymás utáni azonos helyszínt, képet, országot és Clue-kategóriát.
- Kiegyensúlyozott ország-, régió-, kategória- és nehézségmixet használjon.
- Az új kérdések kapjanak megfelelő prioritást.
- A helyesen megválaszolt, friss kérdések megjelenési súlya csökkenjen.
- A hibás vagy bizonytalan válaszok a tanulási algoritmus szerint kerüljenek vissza.
- Az ismétlés-kerülés nem írhatja felül az esedékes tanulási ismétlést; ilyen esetben a rendszer magyarázza vagy kezelje külön az ismétlő kört.
- Ne legyen pusztán válaszlehetőség-sorrend változtatásból álló „új kérdés”.
- Ha egy országban kevés a minőségi kérdés, a rendszer ne gyártson hamis változatosságot: jelezze a korlátozott készletet, és bővítse a merítést.

A kiválasztási logika legyen determinisztikusan tesztelhető, súlyozott és konfigurálható. Naplózható legyen, miért került be egy kérdés a körbe.

## 7. Street View és térképek

A helyszínmegjelenítés elsődlegesen a Google Maps Platform hivatalos Street View/API-megoldásaira épüljön, az aktuális szolgáltatási feltételek betartásával.

Követelmények:
- csak hivatalos, engedélyezett API-használat;
- a helyszínhez tartozó ország/régió és kérdésmetaadatok pontos nyilvántartása;
- elérhetőség ellenőrzése és hibás helyszínek kiszűrése;
- megfelelő fallback, ha egy helyszín nem tölthető be;
- API-hibák és kvótakorlátok kezelése;
- API-kulcsok korlátozása és titkos értékek szerveroldali védelme;
- a Google tartalmak tárolására, gyorsítótárazására, attribúciójára és megjelenítésére vonatkozó szabályok betartása.

A Street View-lefedettség országonként és időben változhat. Az ország csak akkor kerüljön az aktív kérdéskészletbe, ha elegendő minőségi, jogszerűen használható kérdés és helyszín áll rendelkezésre.

Térképes funkciók:
- interaktív világtérkép;
- ország- és régióválasztás;
- térképen történő válaszadás;
- földrajzi statisztikák;
- később országon belüli régiótérképek.

## 8. Földrajzi bevezetés

Fokozatos bevezetés:
1. Európa – megfelelően lefedett és ellenőrzött országok.
2. Észak- és Dél-Amerika.
3. Ázsia.
4. Afrika és Óceánia.
5. folyamatos bővítés és lefedettségfrissítés.

A sorrend nem jelenti azt, hogy minden ország automatikusan bekerül. A minőség és a ténylegesen használható tartalom a döntő.

## 9. Tanulási rendszer

A platform tartalmazzon:
- spaced repetition algoritmust;
- országonkénti tudásszintet;
- régiónkénti tudásszintet;
- Clue-kategóriánkénti teljesítményt;
- gyakori országkeverések elemzését;
- hibás kérdések gyűjteményét;
- személyre szabott gyakorlási ajánlásokat;
- opcionális válasz előtti confidence ratinget.

A rendszer különböztesse meg a biztos tudást a szerencsés találattól. A tanulási algoritmus kezdetben egyszerű, jól tesztelt és konfigurálható legyen; ne alkalmazzon indokolatlanul összetett, átláthatatlan modellt.

## 10. Statisztikák és analitika

Mutassa legalább:
- megválaszolt kérdések száma;
- helyes/hibás válaszok és pontosság;
- átlagos válaszidő;
- országonkénti, régiónkénti és Clue-kategóriánkénti teljesítmény;
- gyakori országkeverések;
- nehézségi szint szerinti eredmények;
- confidence és helyesség kapcsolata;
- heti/havi trendek;
- fejlődés az előző időszakhoz képest.

## 11. Hitelesítés és felhasználói fiókok

Hitelesítési módok:
- e-mail/jelszó;
- Google OAuth;
- Discord OAuth;
- további szolgáltatók később.

A vendég munkamenetből a regisztráció utáni fiókba történő adatátvitel legyen biztonságos és egyértelmű, ha megvalósítható.

A tanári és diákfunkciók opcionálisak; a GeoTrainer alapvető gyakorlási élménye ezek nélkül is teljes értékű legyen.

## 12. Közösségi kérdésbeküldés és moderáció

Bármely regisztrált felhasználó beküldhessen kérdést, de a beküldés nem jelent automatikus publikálást.

Folyamat:
1. beküldő létrehozza a kérdést;
2. megadja a választ, magyarázatot, forrásokat és média/licencadatokat;
3. a rendszer formai és duplikációs ellenőrzést végez;
4. a kérdés pending_review állapotba kerül;
5. admin/moderátor ellenőrzi;
6. jóváhagyás után kerülhet a nyilvános kérdésbankba.

Státuszok: draft, pending_review, approved, rejected, archived.

A moderáció vizsgálja a pontosságot, forrásokat, licencet, egyértelműséget, duplikációt és esetleges visszaélést. A beküldő maradjon a tartalom szerzője; a beküldési feltételekben világos, nem kizárólagos felhasználási engedélyt kell kérni a szolgáltatás működtetéséhez. A jogi szöveget kiadás előtt szakértővel kell ellenőriztetni.

## 13. Tanár–diák modul

Opcionális modul:
- osztály létrehozása;
- meghívókód/link;
- diákok csatlakozása;
- saját kérdéssorok;
- feladatok és határidők;
- teljesítési eredmények;
- osztályátlag és diákstatisztikák;
- CSV-export.

A hozzáférés és adatmegosztás osztályon belül is szerveroldali jogosultság-ellenőrzéssel történjen.

## 14. Adminisztráció

Adminfelület:
- felhasználók és szerepkörök;
- országok és régiók;
- kérdések és verziók;
- közösségi beküldések és moderáció;
- Street View-helyszínek és lefedettség;
- források, licencek és attribúciók;
- jelentések és tartalomeltávolítás;
- auditnaplók;
- alapvető rendszerbeállítások.

## 15. Javasolt technológiai architektúra

A fejlesztés helyi környezetben induljon, de az alkalmazás ne legyen kizárólag lokális használatra tervezve.

Ajánlott alap:
- Frontend: React + TypeScript.
- Build: Vite.
- UI: Tailwind CSS és saját design system.
- Ikonok: Lucide.
- Backend/adatbázis/auth: Supabase (helyi fejlesztéshez Supabase CLI és Docker-alapú local stack, ha a környezet támogatja).
- Adatbázis: PostgreSQL.
- Térkép/Street View: Google Maps Platform.
- Unit/integration teszt: Vitest.
- E2E: Playwright.
- Verziókezelés: Git.
- Későbbi hosting: Vercel vagy más kompatibilis platform; a backend külön Supabase-projektben.

A meglévő projekt auditja után a tényleges stack-et a működő kód és függőségek alapján kell megerősíteni. Ne történjen indokolatlan technológiaváltás vagy teljes újraírás.

## 16. Adatbázis – logikai entitások

A séma a meglévő kód auditja után pontosítandó. Várható entitások:
- profiles, user_roles;
- countries, continents, regions, coverage_records;
- clue_categories, clues;
- questions, question_options, question_media;
- question_sources, content_sources, media_assets;
- practice_sessions, practice_answers;
- user_question_progress, user_country_stats, user_clue_stats;
- country_confusions, country_comparisons;
- custom_question_sets, custom_question_set_items;
- classes, class_members, class_invites;
- assignments, assignment_results;
- achievements, user_achievements, user_streaks;
- notifications, audit_logs, reports, user_settings.

Ne hozzon létre felesleges táblákat csak azért, mert a listában szerepelnek. Normalizált, indexelt, migrációkkal verziózott sémát készítsen, és dokumentálja a döntéseket.

## 17. Biztonság és adatvédelem

Kötelező:
- Supabase Row Level Security minden felhasználói/adat-hozzáférési útvonalon;
- szerveroldali jogosultság-ellenőrzés;
- titkok kizárása a kliensből és Gitből;
- környezeti változók és `.env.example`;
- inputvalidálás és rate limiting, ahol szükséges;
- auditnapló érzékeny adminműveletekhez;
- biztonságos OAuth callbackek;
- helyes válaszok védelme a válaszadásig;
- adatletöltési és adattörlési folyamat megtervezése;
- GDPR- és kiskorúvédelmi követelmények felmérése nyilvános kiadás előtt.

A jogi megfelelőség nem tekinthető automatikusan megoldottnak pusztán technikai funkciók elkészítésével.

## 18. Nem része az első kiadásnak

- fizetés és előfizetés;
- natív mobilalkalmazás;
- valós idejű multiplayer;
- beépített chat;
- automatikus, ellenőrizetlen AI-kérdésgenerálás;
- Plonkit vagy más harmadik fél tartalmának jogosulatlan másolása;
- komplex közösségi feed.

## 19. Minőségi követelmények és Definition of Done

Egy funkció akkor tekinthető késznek, ha:
- ténylegesen működik, nem csak UI-demó;
- típusellenőrzés és lint hibamentes;
- releváns unit/integration tesztek sikeresek;
- kritikus felhasználói útvonalak E2E teszteltek;
- adatbázis-migráció és RLS ellenőrzött;
- loading, empty, error és success állapotok kezeltek;
- reszponzív és billentyűzettel használható;
- dokumentáció és `.env.example` naprakész;
- ismert korlátozások dokumentáltak.

## 20. Fejlesztési fázisok

A fázisok végrehajtási sorrendje:
0. Project Audit & Stabilization
1. Core Platform & Premium UI
2. Country & Content Engine
3. Practice Engine
4. Learning & Comparison Engine
5. Analytics Engine
6. Admin & Community Content
7. Education Engine
8. Gamification & Community
9. AI Learning Assistant
10. Release Readiness & Deployment

A részletes végrehajtási és autonóm munkamenetet a `GEOTRAINER_DEVELOPMENT_ROADMAP.md` és a `GEOTRAINER_CLAUDE_INSTRUCTIONS.md` írja le.

## 21. Kiadás előtti kötelező emberi döntések

- Google Maps Platform projekt, API-kulcs, billing és költségkeret.
- OAuth szolgáltatók (Google/Discord) alkalmazásregisztrációja és titkai.
- Supabase projekt és éles adatbázis.
- Vercel vagy más hosting fiók és domain.
- E-mail szolgáltató, ha hitelesítő/értesítő e-mailekhez szükséges.
- Adatvédelmi, felhasználási és közösségi tartalmi jogi dokumentumok felülvizsgálata.
- Közösségi moderációs szabályzat és felelősök.
- Éles kiadás jóváhagyása.

Ezeket Claude ne próbálja kitalálni, és ne kérjen titkokat a chatben. Hozzon létre beállítási útmutatót, `.env.example`-t és ellenőrzőlistát.
