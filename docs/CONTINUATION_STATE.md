# Folytatási állapot

**Utolsó frissítés:** 2026-12-09. Minden fázis (0–10) a helyben elvégezhető mértékig kész; a commitok a `git log`-ban.

## Kész és tesztelt
Lásd docs/PHASE_LOG.md és docs/TEST_REPORT.md (lint ✔, typecheck ✔, build ✔, 96/96 Vitest, 7/7 Playwright).

## Nyitott feladatok (prioritás szerint)
1. **Next.js főverzió-frissítés** (npm audit kritikus/magas) – külön ágon; `cookies()`/`headers()`/`params` aszinkron átírás; utána teljes teszt + E2E.
2. **Valódi Supabase-ellenőrzés** a felhasználó által létrehozott teszt-projekten: migrációk + `seed.sql`, regisztráció, vendég → fiók, gyakorlás, moderáció, osztály, fióktörlés. `SupabaseStore`-hibák javítása.
3. `tests-integration/rls.integration.test.ts` frissítése a 0007-es sémára.
4. Lapszintű 404 valódi 404-es státusszal (jogosultság a middleware-ben vagy szűkebb loading-határ).
5. Megosztott rate limit (Redis) éles, több példányos futáshoz.
6. Angol felület: a komponensek szövegeinek kiszervezése a `lib/i18n` szótárba.
7. Tartalom: lektorálás, licencelt képek, moderátor által felvett Street View-helyszínek.

## Folytató prompt
> Olvasd el a `docs/CONTINUATION_STATE.md`, `docs/KNOWN_ISSUES.md` és `docs/ARCHITECTURE.md` fájlokat a geoguessr-trainer projektben. Ne kezdd újra a projektet. Haladj a „Nyitott feladatok” listán sorrendben; minden lépés után futtasd: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`, és frissítsd a TEST_REPORT.md / CONTINUATION_STATE.md fájlokat. Fizetős szolgáltatást ne aktiválj, éles publikálást ne végezz, titkot ne kérj a chatben.
