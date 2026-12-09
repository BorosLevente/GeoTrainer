# Környezeti változók

Helyben a `.env.local` fájlba (gitignore védi), Vercelen a Project Settings › Environment Variables alá kerülnek. Minta: `.env.example`.

| Változó | Kötelező? | Hol látszik | Leírás |
|---|---|---|---|
| `GEOTRAINER_DATA_MODE` | nem | szerver | `demo` vagy `supabase`. Üresen: `supabase`, ha mindhárom Supabase-kulcs ki van töltve, különben `demo`. Ha `supabase`, de hiányzik kulcs, az alkalmazás hibaüzenetet mutat (nem vált csendben demóra). |
| `GEOTRAINER_DEMO_DB` | nem | szerver | A demo fájl-adatbázis útvonala. Alap: `.data/demo-db.json`. Törlésekor a következő indulás újra létrehozza a seedből. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase módban | böngésző is | Supabase › Project Settings › API › Project URL. Nyilvános érték. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase módban | böngésző is | „anon public” kulcs. Nyilvános; a böngésző csak bejelentkezésre használja, adatot az RLS miatt (a válaszokat tartalmazó táblákból) nem olvashat. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase módban | **csak szerver** | A szerveroldali adatréteg (`lib/server/store/supabase.ts`) használja, `server-only` modulból. SOHA ne kapjon `NEXT_PUBLIC_` előtagot. A `tests/security.test.ts` ellenőrzi, hogy csak `lib/server/` alatt (és a proxy-ban – `lib/supabase/middleware.ts` – csak létezés-ellenőrzésként) szerepel. |
| `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED` | nem | böngésző is | `true` esetén megjelenik a Google-gomb. A Client ID/Secret a Supabase Dashboardba kerül (docs/OAUTH_SETUP.md). |
| `NEXT_PUBLIC_AUTH_DISCORD_ENABLED` | nem | böngésző is | Ugyanez Discordra. |
| `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` | nem | böngésző is | Street View panoráma megjelenítése. Nélküle a Street View mód kikapcsolt, minden más működik. Referrer-korlátozás kötelező (docs/GOOGLE_MAPS_SETUP.md). |
| `GOOGLE_MAPS_SERVER_KEY` | nem | **csak szerver** | Moderátori lefedettség-ellenőrzés (Street View metadata). Nélküle mock szolgáltató fut, ami nem igazol lefedettséget, így Street View-kérdés nem hagyható jóvá. |
| `ANTHROPIC_API_KEY` | nem | **csak szerver** | Az AI-asszisztens modellmagyarázata. Nélküle az asszisztens szabályalapú módban fut (ellenőrzött tények + tanulási terv). Az admin felületen is ki kell kapcsolva hagyni / be kell kapcsolni (`ai_assistant_enabled`). |
| `GEOTRAINER_AI_MODEL` | nem | szerver | Alap: `claude-opus-5-5`. |
| `NEXT_PUBLIC_SITE_URL` | élesben igen | böngésző is | Az alkalmazás nyilvános címe (OAuth / jelszó-visszaállítás visszairányításhoz). |
| `GEOTRAINER_INSECURE_COOKIES` | nem | szerver | Csak helyi `npm start` http-n (E2E-tesztek): a demo munkamenet-süti `Secure` jelző nélkül. Élesben tilos. |

## Titkok kezelése
- Titkot ne írj chatbe, issue-ba, `.env.example`-be vagy kódba. A `.env.local` és a `.data/` gitignore alatt van.
- Kiszivárgott kulcsot azonnal forgass (Supabase › API › Reset; Google Cloud › Credentials › Regenerate; Anthropic Console › API keys).
- Az integrációs tesztekhez (`tests-integration/`) KÜLÖN teszt-projekt kulcsait használd, munkamenet-változóként: `$env:TEST_SUPABASE_URL=...`.
