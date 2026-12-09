# GeoTrainer

Magyar nyelvű, sötét témájú földrajzi felismerés-tréner: ellenőrzött, forrásolt kérdések, adaptív és ismétlés-kerülő gyakorlás, okos ismétlés, valós statisztikák, moderált közösségi tartalom, tanári osztályok, játékosítás és forrásokra korlátozott AI-asszisztens.

Next.js 14 (App Router) · TypeScript strict · Tailwind · Supabase (Postgres + Auth) vagy helyi demo mód · d3-geo · Recharts · Zod · Vitest · Playwright · Anthropic SDK

## Gyors kezdés (külső szolgáltatás nélkül)
```powershell
npm install
```
```powershell
Copy-Item .env.example .env.local
```
```powershell
npm run dev
```
http://localhost:3000 – demo fiókok a /login oldal alján (részletek: [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md)).

## Mi működik most helyben
Mind a 8 gyakorlási mód (a Street View kivételével kulcs nélkül), szerveroldali értékelés, adaptív választás és okos ismétlés, statisztikák és tudástérkép, országlapok, összehasonlítás, tananyagok, kedvencek, beküldés és moderáció, adminisztráció, osztályok és feladatok CSV-exporttal, XP/szint/jelvény/napi kihívás/ranglista, adatexport és fióktörlés, AI-asszisztens szabályalapú módban.

## Állapot
- ✔ lint · typecheck · build · 96 Vitest (motorok, szolgáltatások, biztonság, PGlite-migráció + RLS) · 7 Playwright E2E – [docs/TEST_REPORT.md](docs/TEST_REPORT.md)
- Nem tesztelt (fiók kell): valódi Supabase, Google/Discord OAuth, Google Maps, valódi AI-modellhívás – [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md)
- Kiadás előtt: Next.js főverzió-frissítés (npm audit), tartalomlektorálás, jogi szövegek.

## Dokumentáció
| Dokumentum | Tartalom |
|---|---|
| [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) | helyi telepítés, parancsok |
| [docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md) | környezeti változók, titokkezelés |
| [docs/DATABASE_SETUP.md](docs/DATABASE_SETUP.md) | Supabase: migrációk, seed, Auth, első admin |
| [docs/OAUTH_SETUP.md](docs/OAUTH_SETUP.md) | Google és Discord bejelentkezés |
| [docs/GOOGLE_MAPS_SETUP.md](docs/GOOGLE_MAPS_SETUP.md) | Street View, kulcskorlátozás, költségkeret |
| [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) | Vercel, domain, éles adatbázis |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | rétegek, ADR-ek |
| [docs/TEST_REPORT.md](docs/TEST_REPORT.md) · [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) | tesztek, korlátok |
| [docs/PHASE_LOG.md](docs/PHASE_LOG.md) · [docs/CONTINUATION_STATE.md](docs/CONTINUATION_STATE.md) | fázisnapló, folytatás |
| [docs/GEOTRAINER_MASTER_SPECIFICATION.md](docs/GEOTRAINER_MASTER_SPECIFICATION.md) · [docs/GEOTRAINER_DEVELOPMENT_ROADMAP.md](docs/GEOTRAINER_DEVELOPMENT_ROADMAP.md) · [docs/GEOTRAINER_CLAUDE_INSTRUCTIONS.md](docs/GEOTRAINER_CLAUDE_INSTRUCTIONS.md) | specifikáció |

## Tartalom és jogok
A kérdések saját megfogalmazású, nyilvános forrásokra (ISO 3166, UN M49, IANA Root Zone Database, Wikipédia-összesítések a nemzetközi gépjárműjelzésekről, hívószámokról és közlekedési oldalról) hivatkozó tények; más tanulóoldalak (pl. Plonkit) tartalmát nem másoljuk. A GeoTrainer független projekt, nem kapcsolódik a GeoGuessr AB-hez (a mappa- és csomagnév a korábbi munkanévből maradt).
