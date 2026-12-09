# Éles telepítés (Vercel + Supabase)

> Állapot: **nem volt élesítve**. Az éles publikálás, domain-vásárlás és fizetős csomagok aktiválása a te döntésed és műveleted. Az alábbi lista a szükséges lépéseket rögzíti.

## Kiadás előtti kötelező teendők
1. **Next.js frissítése.** A jelenlegi `next@14.2.15`-re az `npm audit` kritikus/magas besorolású figyelmeztetéseket ad (Image Optimizer DoS, RSC cache poisoning, rewrites SSRF), és a `zod`/`postcss` csomagokra is van figyelmeztetés. A javítás főverzió-váltás (Next 15/16 – breaking: aszinkron `cookies()`/`params`), ezért külön, tesztelt lépésként kell elvégezni (docs/KNOWN_ISSUES.md).
2. A seed-tartalom emberi lektorálása; a jogi oldalak (`/legal/privacy`, `/legal/terms`) véglegesítése jogász bevonásával (jelenleg PISZKOZAT felirattal).
3. A `tests-integration/` frissítése a 0007-es sémára, és futtatása egy külön Supabase teszt-projekt ellen.

## Supabase (éles projekt)
1. Külön éles projekt (ne a fejlesztői). Ajánlott: Pro csomag a napi mentés és a szüneteltetés elkerülése miatt (fizetős – a te döntésed).
2. docs/DATABASE_SETUP.md 2–5. lépései.
3. Auth › URL Configuration: Site URL = `https://<domain>`; Redirect URLs: `https://<domain>/auth/callback`.
4. Auth › Rate limits és e-mail: saját SMTP (a beépített küldő erősen korlátozott).

## Vercel
1. vercel.com › Add New Project › a Git-repó importálása (Framework: Next.js; Root: `geoguessr-trainer`, ha a repó gyökere a szülőmappa).
2. Environment Variables (Production):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `GEOTRAINER_DATA_MODE=supabase`
   - `NEXT_PUBLIC_SITE_URL=https://<domain>`
   - opcionálisan: OAuth-kapcsolók, Maps-kulcsok, `ANTHROPIC_API_KEY`
   - **ne** állítsd: `GEOTRAINER_INSECURE_COOKIES`, `GEOTRAINER_DEMO_DB`
3. Biztonsági háló: Vercelen (`VERCEL=1`) hiányzó Supabase-konfiguráció esetén az alkalmazás **nem** vált demo módra, hanem hibaüzenetet mutat, mert a demo fiókok jelszavai nyilvánosak.
4. Preview-környezethez külön (teszt) Supabase-projekt ajánlott.

## Domain
1. Vercel › Project › Settings › Domains › Add; a DNS-szolgáltatónál a megadott A/CNAME rekord.
2. Frissítsd: `NEXT_PUBLIC_SITE_URL`, Supabase URL Configuration, Google OAuth origin, Google Maps referrer-korlát.

## Üzemeltetési megjegyzések
- A sebességkorlát (rate limit) jelenleg folyamaton belüli memóriában van; Vercel több példánya között nem közös. Nagyobb forgalomnál cseréld megosztott tárra (pl. Upstash Redis) – docs/KNOWN_ISSUES.md.
- Mentés: Supabase › Database › Backups (Pro: napi, PITR külön).
- Naplók: Vercel › Logs (a szerver `[geotrainer]` előtaggal naplózza a váratlan hibákat; titkot nem naplóz).
- Felhasználói adatkérés (GDPR): a felhasználó maga exportálhat (Beállítások › Adataim › „Összes adatom letöltése (JSON)”) és törölheti a fiókját („TÖRLÉS” megerősítéssel).
