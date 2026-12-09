# GeoGuessr Trainer

Magyar nyelvű, sötét témájú GeoGuessr-tanuló webalkalmazás (Next.js 14 App Router, TypeScript, Tailwind, Supabase). Fázis: **Phase 1.1 – stabilizáció és integráció** (verzió 0.2.0).

> **Állapot röviden:** a kód lefordul, a 108 egységteszt, a typecheck és a lint a fejlesztői sandboxban sikeres, a migrationök pedig lefutottak helyi PostgreSQL 16-on. **Valódi Supabase-projekt ellen és böngészőben még nem lett kipróbálva.** Részletek: `docs/DEVELOPMENT_STATUS.md`.

## Előfeltételek
- Node.js 20 LTS vagy újabb, npm
- Ingyenes Supabase-fiók (supabase.com)

## Telepítés (részletesen: `docs/SUPABASE_SETUP.md`)
1. Csomagold ki a ZIP-et, és lépj a mappába: `cd geoguessr-trainer`
2. `npm install`
3. Hozz létre egy Supabase-projektet, és az **SQL Editorban** futtasd SORRENDBEN a `supabase/migrations/` mind az 5 fájlját: `0001_schema.sql`, `0002_rls.sql`, `0003_seed_categories.sql`, `0004_security_hardening.sql`, `0005_admin_questions_storage.sql`.
   - Ha a projekten korábban csak a 0001–0003 futott, elég a 0004 és 0005 futtatása. A 0004 és 0005 újrafuttatható.
4. `Copy-Item .env.example .env.local`, majd töltsd ki: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase › Project Settings › API). A service_role kulcsot **ne** add meg sehol.
5. Supabase › Authentication › URL Configuration: Site URL = `http://localhost:3000`, Redirect URL = `http://localhost:3000/auth/callback`
6. `npm run dev` → http://localhost:3000
7. Regisztrálj (diák és tanár külön fiókkal). Admin kinevezése **csak** az SQL Editorból lehetséges (kliensről szándékosan nem):
   `update public.profiles set role = 'admin' where id = '<USER-UUID>';` (az UUID az Authentication › Users listában van). A tanári fiók NEM kap automatikusan admin jogot.
8. Ellenőrizd a Storage › `question-images` bucketet (lásd `docs/SUPABASE_SETUP.md`).

## Parancsok
| Parancs | Cél |
|---|---|
| `npm run dev` | fejlesztői szerver |
| `npm run build` / `npm start` | éles build / futtatás |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript-ellenőrzés |
| `npm test` | Vitest egységtesztek (mockolt, nem igényel Supabase-t) |
| `npm run test:integration` | valós Supabase elleni RLS-tesztek (külön teszt-projekt kell, lásd `docs/TESTING.md`) |

## Tartalom
Az országok és kérdések nincsenek előre feltöltve (nem találunk ki adatot). Az Adminisztráció felületen vehetők fel, ellenőrzött forrásból, forrás- és licencmezőkkel. Plonkit-import: Phase 2.

## Dokumentáció
`docs/PROJECT_OVERVIEW.md` · `ARCHITECTURE.md` · `DATABASE_SCHEMA.md` · `FEATURES.md` · `DESIGN_SYSTEM.md` · `SECURITY.md` · `SUPABASE_SETUP.md` · `TESTING.md` · `DEVELOPMENT_STATUS.md` · `CLAUDE_HANDOFF.md`

## Vercel
Importáld a repót, és add meg a két `NEXT_PUBLIC_…` környezeti változót. A Supabase Auth URL-beállításokban add hozzá az éles domaint is.
