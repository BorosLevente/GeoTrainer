# Helyi telepítés és futtatás

## Előfeltételek
- Node.js 20 LTS vagy újabb (tesztelve: Node 24, Windows 11)
- npm

## 1. Azonnali, külső szolgáltatás nélküli demo mód (ajánlott első lépés)
```powershell
npm install
```
```powershell
Copy-Item .env.example .env.local
```
```powershell
npm run dev
```
Nyisd meg: http://localhost:3000

- A `.env.example` alapból `GEOTRAINER_DATA_MODE=demo` értéket tartalmaz: az adatok a `.data/demo-db.json` fájlban tárolódnak (első induláskor a seedből jön létre).
- Bejelentkezés: a /login oldal alján a demo fiókok listája (kattintással kitölti az űrlapot):

| Szerep | E-mail | Jelszó |
|---|---|---|
| Admin | admin@geotrainer.local | Demo-Admin-2026 |
| Moderátor | moderator@geotrainer.local | Demo-Moderator-2026 |
| Tanár | tanar@geotrainer.local | Demo-Tanar-2026 |
| Diák | diak@geotrainer.local | Demo-Diak-2026 |

  Ezek nyilvános demo-jelszavak, kizárólag helyi használatra. A demo mód Vercelen automatikusan nem kapcsol be (docs/DEPLOYMENT_GUIDE.md).
- Vendégként is kipróbálható („Folytatás vendégként”).
- Tiszta lap: állítsd le a szervert, töröld a `.data/demo-db.json` fájlt, indítsd újra.

## 2. Supabase mód
1. docs/DATABASE_SETUP.md (projekt, migrációk, seed, Auth, első admin).
2. `.env.local`: `GEOTRAINER_DATA_MODE=supabase` (vagy üresen hagyva), és a három Supabase-változó.
3. `npm run dev`. Ha valamelyik kulcs hiányzik, az oldal tetején magyar hibaüzenet jelenik meg.

## 3. Opcionális integrációk
- Google / Discord bejelentkezés: docs/OAUTH_SETUP.md
- Street View: docs/GOOGLE_MAPS_SETUP.md
- AI-asszisztens: `ANTHROPIC_API_KEY` a `.env.local`-ba (a kulcsot az Anthropic Console › API keys alatt hozhatod létre), majd Adminisztráció › Beállítások › AI-asszisztens bekapcsolva. Kulcs nélkül az asszisztens szabályalapú módban működik.

## Parancsok
| Parancs | Cél |
|---|---|
| `npm run dev` | fejlesztői szerver (3000) |
| `npm run build`, `npm start` | éles build és futtatás |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Vitest: motorok, szolgáltatások, biztonság, PGlite-adatbázis (96 teszt) |
| `npm run db:check` | csak a migráció + seed + RLS teszt (PGlite) |
| `npm run seed:sql` | `supabase/seed.sql` újragenerálása |
| `npx playwright install chromium` | egyszer, az E2E-hez |
| `npm run build; npm run test:e2e` | Playwright E2E (saját szerver a 3100-as porton, külön demo adatbázissal) |
| `npm run test:integration` | valós Supabase teszt-projekt elleni RLS-tesztek (jelenleg elavult, docs/KNOWN_ISSUES.md) |
