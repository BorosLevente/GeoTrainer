> **Elavult (Phase 1.1 állapot).** Az aktuális információ: ARCHITECTURE.md és GEOTRAINER_MASTER_SPECIFICATION.md. Ez a fájl történeti referencia.

# Funkciók
## Phase 1 (megmaradt)
Regisztráció, belépés, kilépés, jelszó-visszaállítás, védett oldalak, profilnév; dashboard; országlista (keresés, kontinens) és adatlap; tananyag-böngésző; gyakorlás (egy ország, összehasonlítás, véletlen; kategória/nehézség/darabszám/típus; képes, feleletválasztós, igaz-hamis, szöveges); eredményösszegzés; statisztikák (Recharts).

## Phase 1.1 – új és javított
- **Admin**: országok (keresés név/ISO szerint, kontinens-szűrő, HU/EN név, forrás/licenc), kategóriák, tananyagok (ország/kategória legördülőből), tananyagképek (tananyag legördülőből, feltöltéssel). Törlés előtt megerősítő panel a következmények leírásával. Hibák magyarul, UUID kézi megadása sehol nincs.
- **Kérdésszerkesztő** (Admin › Kérdések): egy űrlapon típus, szöveg, kategória, több ország (legördülő + szűrő), nehézség, kép (URL vagy feltöltés + előnézet + alt + forrás), válaszlehetőségek (pontosan egy helyes), igaz/hamis választó, elfogadott szöveges válaszok, magyarázat, forrás, licenc. Mentés egy tranzakcióban (RPC); kliens- és szerveroldali validáció.
- **Képfeltöltés**: `question-images` bucket, JPEG/PNG/WebP, max 2 MB, csak admin írhat; alt szöveg kötelező.
- **Kedvencek**: csillag a tananyaglistában és az országadatlapon, külön „Kedvencek” oldal, üres/betöltési/hibaállapot, felhasználónként elkülönítve, adatbázisban tárolva.
- **Gyakorlás**: minden válasz mentése visszajelzéssel (Mentés… / Elmentve / hiba + Újrapróbálás); továbblépés csak mentett válasz után; a munkamenet lezárása (`finished_at`) újrapróbálható; megszakítás gomb, amely folyamatban lévő vagy sikertelen mentés mellett nem enged megszakítani (magyar magyarázattal, a válasz nem vész el), és sikertelen lezárásnál újrapróbálható; böngészőbezárás-figyelmeztetés mentetlen válasznál; lejárt munkamenet jelzése.
- **Statisztika**: csak elmentett válaszokból; többországos kérdések külön „összehasonlító” csoportban, nem az első országhoz; a „gyakorlási alkalmak” a ténylegesen mentett válaszokkal rendelkező munkamenetek száma.
- **Biztonság**: RLS-javítás, szerep-védelem, anon kizárva (lásd `SECURITY.md`).

## Ismert korlátok
- Az admin listák 300 (kérdéseknél 200) elemre korlátozottak; keresés van, lapozás nincs.
- A statisztika az utolsó 5000 mentett választ dolgozza fel.
- Feltöltött, de nem használt képek nem törlődnek automatikusan a bucketből.
- Nincs felhasználói szerepkezelő felület (szándékosan: SQL Editor).
- Nincs feltöltött országadat/kérdés.
- A „question_options” és „question_countries” nyers admin fülek megszűntek; helyettük a kérdésszerkesztő van.
