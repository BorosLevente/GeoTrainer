# Tesztjelentés

Környezet: Windows 11, Node 24.15, npm; Next 16.5 / React 19 / Vitest 5; Docker nincs. Dátum: 2026-12-09 (a Next 16 frissítés után újrafuttatva). Az alábbi eredmények ténylegesen lefutott parancsokból származnak.

## Összefoglaló
| Ellenőrzés | Parancs | Eredmény |
|---|---|---|
| Lint | `npm run lint` | ✔ nincs figyelmeztetés / hiba |
| Típusellenőrzés | `npm run typecheck` | ✔ hibamentes (TS strict) |
| Éles build | `npm run build` | ✔ lefordul, minden route dinamikus, nincs build-időbeli hiba |
| Egység + szolgáltatás + adatbázis | `npm test` | ✔ **96/96** (8 fájl) |
| Migráció + seed + RLS valódi PostgreSQL-en | `npm run db:check` (PGlite) | ✔ 8/8 (a 96-ban benne) |
| E2E (Playwright, Chromium) | `npm run build; npm run test:e2e` | ✔ **7/7** (5 asztali + 2 mobil nézet) |
| Kézi böngészős füstteszt | dev szerver + beépített böngésző | ✔ nyitólap, vendégbelépés, gyakorlási kör szerveroldali értékeléssel, tudástérkép, jogosultsági átirányítások |
| Valódi Supabase-projekt | – | **BLOCKED** – nincs Supabase-projekt / kulcs |
| Google / Discord OAuth | – | **BLOCKED** – nincs OAuth-alkalmazás |
| Google Maps / Street View | – | **BLOCKED** – nincs kulcs és billing |
| AI-modellhívás (Anthropic API) | – | **BLOCKED** – nincs `ANTHROPIC_API_KEY`; a logika kiváltott modellhívóval tesztelt |
| `tests-integration/` (valós Supabase RLS) | `npm run test:integration` | **BLOCKED / elavult** – a 0007 előtti sémára íródott |

## Tesztfájlok
| Fájl | Tesztek | Mit ellenőriz |
|---|---|---|
| `tests/engines.test.ts` | 30 | kérdésválasztó (determinizmus, ismétlés- és országismétlés-kerülés, esedékes ismétlés ≤40%, indoklás minden választásnál, kis készlet jelzése, ismétlő mód, kategória-váltakozás); SRS; szerveroldali értékelés (ékezet-/elírás-tűrés, érvénytelen opció); válaszlehetőségek; analitika (üres adat, összekeverés, kalibráció, időszakok, **50 000 válasz < 2 s**: mért ~0,5 s); XP-plafon, szint, sorozat, jelvény, napi kihívás; moderációs átmenetek (saját beküldés nem hagyható jóvá); vázlatséma; duplikátumszűrés; meghívókód; CSV-injekció elleni védelem |
| `tests/practice-service.test.ts` | 14 | a kliensnézet nem tartalmaz helyes választ; nincs kérdés- és országismétlés; idempotens, szerveroldali értékelés; manipulált (fel nem kínált) válasz elutasítása; más felhasználó köre; lezárt kör; villámkérdés időtúllépése szerveroldalon; összehasonlító, szabad válaszos, régiós és képes mód; vázlat soha nem kerül gyakorlásba; ismétlő mód; 50/50 segítség |
| `tests/services.test.ts` | 12 | beküldés → moderátori jóváhagyás ellenőrzőlistával + audit; elutasítás indokkal; idegen vázlat láthatatlansága; licencengedély; hibajelentés; osztály: csak tanár hoz létre, diák nem látja társai eredményét, kívülálló/idegen tanár nem fér hozzá, CSV-export; admin CRUD validálással, szerepkiosztás, beállítás + audit; statisztika tárolt válaszokból; ranglista opt-in; GDPR-export csak saját adat, jelszó-hash nélkül; demo hitelesítés (azonos hibaüzenet, csak token-hash tárolódik, lejárat, kijelentkezés); vendég → regisztráció adatmegtartással; AI-asszisztens kulcs nélkül / kiváltott modellel / elutasításnál / tény hiányában |
| `tests/db.test.ts` | 8 | PGlite: 0001–0007 migráció + `seed.sql` kétszer (idempotens); státusz-megkötés; `authenticated` és `anon` szerepkörrel: válaszokat tartalmazó táblák zártak (adminnak is a kliensen át), eredményírás tiltott, osztály-láthatóság, audit csak adminnak, szerep nem adható magunknak, role oszlop nem írható, anon nem olvas |
| `tests/security.test.ts` | 20 | jogosultsági segédfüggvények; migrációk statikus ellenőrzése; service-role kulcs csak `lib/server/`-ben; `server-only` jelölés; kliens komponens nem importál szervermodult; nincs `NEXT_PUBLIC_` titok; `.gitignore` |
| `tests/config.test.ts` | 4 | módválasztás; Vercelen nincs csendes demo-visszaesés; helykitöltő kulcs nem érvényes |
| `tests/practice.test.ts`, `tests/schemas.test.ts` | 8 | szövegnormalizálás, űrlap- és adminsémák |

## E2E (e2e/)
| Teszt | Nézet |
|---|---|
| nyitólap; védett oldal → /login?next= | asztali, mobil |
| vendég: kör indítása, 3 válasz szerveroldali visszajelzéssel, összesítő | asztali, mobil |
| diák nem látja az admin/moderációs felületet, admin igen | asztali |
| diák beküld (API), saját jóváhagyás 403, moderátor az ellenőrzőlista bepipálása után jóváhagy (UI) | asztali |
| tanár osztályt hoz létre, diák meghívókóddal csatlakozik | asztali |

## Hibák, amelyeket a tesztelés talált és javítottunk
- Érvénytelen UUID route-paraméter 500-at adhatott Supabase-en → UUID-őr a `route()` wrapperben és a szolgáltatásokban.
- Moderátori szerkesztés elveszítette az igazolt Street View `pano_id`-t → megmarad, ha a koordináta nem változik.
- A route-wrapper elnyelte a Next.js belső „dynamic server usage” jelzését (build-naplóban 500-as hibaként) → a Next vezérlő-hibái továbbengedve.
- Az AI-tudásbázis-keresés nem talált rövid kódokra („CH”, „.hu”, „+36”) → kódillesztés.
- Hiányzó Supabase-konfiguráció Vercelen csendben demo módot (nyilvános jelszavakat) adott volna → hibaüzenet.

## Nem lefedett / korlátok
- React-komponensek egységtesztje nincs (a felület E2E-vel és kézzel ellenőrzött).
- `SupabaseStore` (PostgREST-leképezés) automatikus teszt nélkül – valódi Supabase kell.
- Teljesítmény: csak az analitika mérve; terheléses teszt nincs.
- Akadálymentesség: szemantikus jelölés, fókusz, billentyűparancsok, `aria-live` megvan; automatikus axe-audit nem futott.
