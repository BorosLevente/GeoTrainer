# GEOTRAINER – ONE-SHOT AUTONOMOUS IMPLEMENTATION PROMPT

Olvasd el teljes egészében a projektben található alábbi dokumentumokat:
- `GEOTRAINER_MASTER_SPECIFICATION.md`
- `GEOTRAINER_DEVELOPMENT_ROADMAP.md`
- `GEOTRAINER_CLAUDE_INSTRUCTIONS.md`

Ha a fájlok a `docs/` mappában vannak, ott keresd őket. Ha még nem léteznek, keresd meg a projekt gyökerében vagy a mellékelt dokumentumcsomagban. Ezek a GeoTrainer jóváhagyott termék- és fejlesztési követelményei.

A feladatod a teljes GeoTrainer projekt megvalósítása egyetlen munkamenetben, amennyire a rendelkezésre álló környezet ezt lehetővé teszi.

KÖTELEZŐ MUNKAMENET:
1. Először auditáld a meglévő projektet, a Git állapotot, a technológiákat, a függőségeket, a működő funkciókat és a teszteket.
2. Ne törölj vagy írj újra működő kódot indok nélkül. A jelenlegi projektet fejleszd tovább, ha alkalmas.
3. Az audit után hajtsd végre a `GEOTRAINER_DEVELOPMENT_ROADMAP.md` összes fázisát a megadott sorrendben.
4. A fázisok belső ellenőrzési kapuk: mindegyik végén tesztelj, javíts és dokumentálj, de ne kérj rutinszerű felhasználói jóváhagyást, és ne várj új promptokra.
5. Egy külső API-kulcs, OAuth secret, billing vagy felhős fiók hiánya ne állítsa le az egész fejlesztést. Készíts működő adaptert, mock/demo módot, konfigurációs mintát és pontos beállítási útmutatót, majd folytasd a többi feladattal.
6. Ne végezz fizetős szolgáltatás-aktiválást, éles publikálást, visszafordíthatatlan adatbázis-módosítást vagy adatvesztést okozó műveletet külön emberi engedély nélkül. Ne kérj titkokat a chatben.
7. A végén add át a teljes lokálisan futtatható projektet, a tesztjelentést, a dokumentációt és a felhasználó által elvégzendő kézi beállítások pontos, sorrendbe rendezett listáját.

A végső átadásban különítsd el:
- mi működik már most helyben;
- mi használ mock/demo adatot;
- mihez kell Supabase-projekt;
- mihez kell Google OAuth;
- mihez kell Discord OAuth;
- mihez kell Google Maps Platform API és billing;
- mi szükséges később Vercelhez, domainhez és éles adatbázishoz.

Ne állíts olyat, amit nem teszteltél. Ha a teljes munka a futási korlátok miatt nem fér bele, frissítsd a `docs/CONTINUATION_STATE.md` fájlt pontos folytatási állapottal, és adj egy rövid promptot a folytatáshoz. Ne kezdd újra a projektet.

Most kezdd a teljes auditot, majd folytasd önállóan a megvalósítással.
