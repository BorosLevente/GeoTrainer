# OAuth beállítása (Google, Discord)

> Állapot: a kód kész (`components/AuthForm.tsx` → `signInWithOAuth`, `app/auth/callback/route.ts`), de **valódi Google/Discord-alkalmazással nem volt tesztelve** – ehhez a te fiókjaid kellenek. Demo módban az OAuth-gombok rejtve vannak.

A Client Secret **csak a Supabase Dashboardba** kerül; az alkalmazás kódja és a `.env.local` nem tartalmazza.

Supabase visszahívási cím (mindkét szolgáltatónál ezt kell megadni):
`https://<PROJECT-REF>.supabase.co/auth/v1/callback`

## Google
1. console.cloud.google.com › új projekt (pl. „GeoTrainer”).
2. APIs & Services › OAuth consent screen: External; alkalmazásnév, támogatási e-mail; scope-ok: `email`, `profile`, `openid`. Tesztfázisban add hozzá a tesztfelhasználókat.
3. Credentials › Create credentials › OAuth client ID › Web application.
   - Authorized JavaScript origins: `http://localhost:3000`, élesben `https://<domain>`
   - Authorized redirect URIs: `https://<PROJECT-REF>.supabase.co/auth/v1/callback`
4. A Client ID-t és Secretet másold: Supabase › Authentication › Providers › Google › Enable.
5. `.env.local`: `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true`, majd indítsd újra a szervert.

## Discord
1. discord.com/developers/applications › New Application.
2. OAuth2 › Redirects: `https://<PROJECT-REF>.supabase.co/auth/v1/callback`.
3. Client ID + Client Secret (Reset Secret) → Supabase › Authentication › Providers › Discord › Enable.
4. `.env.local`: `NEXT_PUBLIC_AUTH_DISCORD_ENABLED=true`.

## Supabase URL Configuration
Authentication › URL Configuration › Redirect URLs: `http://localhost:3000/auth/callback` és élesben `https://<domain>/auth/callback`. A callback csak belső (`/`-rel kezdődő, nem `//` vagy `/\`) `next` célra irányít tovább.

## Ellenőrzés
1. /login › „Folytatás Google-lel” → Google-fiók választó → visszatérés a /dashboard oldalra.
2. Supabase › Authentication › Users: megjelent a felhasználó, `public.profiles`-ban van sora.
3. Hiba esetén a /login oldal `?error=oauth` paraméterrel, magyar hibaüzenettel jelenik meg; a részleteket a Supabase › Logs › Auth mutatja.
