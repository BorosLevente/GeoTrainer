# Architektúra

## Rétegek
```
Böngésző (React kliens komponensek)
   │  fetch /api/*  (JSON, Origin-ellenőrzés, rate limit)        szerverkomponensek (app/(app)/**/page.tsx)
   ▼                                                                │
app/api/**/route.ts  ── route() wrapper: getCtx, UUID-őr, hibaleképezés ┘
   ▼
lib/server/services/*   üzleti szabályok + jogosultság (requireViewer / requireModerator / requireAdmin …), audit
   ▼
lib/engine/*            tiszta, determinisztikus motorok (selection, srs, grading, distractors, analytics,
                        gamification, moderation, education, recommendations) – I/O nélkül, egységtesztelve
   ▼
lib/server/store/*      DataStore interfész:  MemoryStore / FileStore (demo)  |  SupabaseStore (service role, server-only)
   ▼
.data/demo-db.json      vagy      Supabase Postgres (RLS: a kliens a válaszokat tartalmazó táblákhoz nem fér hozzá)
```

- **Hitelesítés:** demo módban saját (scrypt-jelszó, httpOnly `gt_session` süti, csak a token sha256-hash-e tárolódik); Supabase módban Supabase Auth (`@supabase/ssr` sütik), anonim bejelentkezés a vendégmódhoz. Mindkettő ugyanarra a `Viewer` objektumra képeződik le (`lib/server/auth/session.ts`).
- **Proxy** (`proxy.ts` → `lib/supabase/middleware.ts`; Next 16-ban a middleware neve proxy, Node.js futtatókörnyezetben): csak környezeti változókból dönti el a módot, a Supabase-munkamenetet frissíti; védett oldalakat `/login?next=`-re irányít. A végleges jogosultság-ellenőrzés mindig a szolgáltatásrétegben történik.
- **Mód** (`lib/server/config.ts`): `GEOTRAINER_DATA_MODE` vagy automatikus; Vercelen konfiguráció nélkül hibát ad (nincs csendes demo).
- **Térkép:** saját d3-geo + TopoJSON (world-atlas 50m, dinamikus import) – kulcs nélkül működik. Street View: Google Maps JS API, csak kulccsal.
- **AI:** `lib/server/ai/` – ellenőrzött tudásbázis-keresés (`knowledge.ts`) + Anthropic SDK (`assistant.ts`, `claude-opus-5-5`, alacsony effort, szerveroldali refusal-fallback). A forrásolt tények és a modell szövege külön mezőben jön vissza és külön jelenik meg.

## Fontos könyvtárak
| Útvonal | Tartalom |
|---|---|
| `app/(app)/` | védett oldalak: dashboard, practice, stats, challenges, map, countries, compare, lessons, favorites, assistant, classes, submit, submissions, moderation, admin, settings |
| `app/api/` | 37 route handler (gyakorlás, kérdések, jelentések, osztályok, admin, me, auth/demo, assistant) |
| `components/` | felület (practice, geo, stats, content, admin, classes, ui) |
| `lib/engine/` | tiszta motorok |
| `lib/server/` | szerveroldali réteg (`server-only`) |
| `lib/seed/` | kurált kezdő tartalom + demo fiókok; `scripts/generate-seed-sql.ts` → `supabase/seed.sql` |
| `supabase/migrations/` | 0001–0007 |
| `tests/`, `e2e/` | Vitest, Playwright |

## ADR-1: Szerveroldali értékelés (BFF) a böngészőből írt Supabase-gyakorlás helyett
**Állapot:** elfogadva (Phase 3).
**Kontextus:** a Phase 1.1 kliens a `questions` táblából a helyes választ is letöltötte, a böngészőben értékelt, és közvetlenül írta az `attempts` táblát. A specifikáció szerint a helyes válasz a válaszadásig nem lehet a kliensen, az eredmény nem lehet manipulálható, és az adaptív választás indoklását naplózni kell.
**Döntés:** minden gyakorlási és tartalmi művelet Next.js route handlereken / szerverkomponenseken át fut; az adatréteg a `DataStore` interfész (demo: fájl, Supabase: service role). A 0007-es migráció a `questions`, `question_options`, `question_countries` táblákat és az `attempts`/`practice_sessions` írását elzárja az `authenticated` szereptől.
**Következmények:** + a válasz nem szivárog, az értékelés és a statisztika hiteles, ugyanaz a kód fut demo és Supabase módban, a demo mód külső szolgáltatás nélkül kipróbálható. − A service-role kulcs a szerveren szükséges (csak `lib/server/`, teszt ellenőrzi); a jogosultság-ellenőrzés felelőssége a szolgáltatásrétegé (szolgáltatás-tesztek fedik), az RLS második védővonal.

## ADR-2: Demo mód fájl-adatbázissal
**Döntés:** Supabase-kulcsok nélkül a teljes alkalmazás helyi JSON-fájlon fut, a demo fiókok seedből jönnek. **Következmény:** azonnali kipróbálhatóság és E2E-tesztelhetőség Docker nélkül; éles használatra nem alkalmas (egy folyamat, nyilvános demo jelszavak) – Vercelen automatikusan nem kapcsol be.

## Olvasási gyorsítótár (2026-12)
`CachingStore` (lib/server/store/cache.ts) a Supabase-tároló elé kerül: a közös, ritkán változó táblák (országok, régiók, kategóriák, kérdések, tananyagok, beállítások) listázását 60 mp-ig tárolja. Saját példányon belüli írás azonnal érvényteleníti az adott táblát; több Vercel-példány között legfeljebb 60 mp-ig látszhat régi adat. Felhasználóhoz kötött szűrésű lekérdezés sosem kerül bele; az egyedi lekérdezés (`first`, pl. válaszértékeléskor) mindig friss.
