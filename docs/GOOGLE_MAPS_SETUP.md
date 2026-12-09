# Google Maps Platform (Street View mód)

> Állapot: az illesztés kész (`components/geo/StreetViewPane.tsx`, `lib/server/maps/streetview.ts`), de **valódi kulccsal nem volt tesztelve**. Kulcs nélkül a Street View gyakorlási mód kikapcsolt, a lefedettség-ellenőrzés mock szolgáltatóval fut, amely semmit nem igazol – így Street View-kérdés nem hagyható jóvá. Minden más funkció (a világtérkép is, amely saját d3/TopoJSON megoldás) kulcs nélkül működik.

**Fizetős szolgáltatás.** A Google Maps Platform billing-fiókot igényel. Az aktiválást te végzed el; állíts be költségkeretet és riasztást.

## Lépések
1. console.cloud.google.com › projekt kiválasztása › Billing: kapcsolj billing-fiókot.
2. APIs & Services › Library: engedélyezd
   - **Maps JavaScript API** (panoráma a böngészőben)
   - **Street View Static API** (a szerver csak a díjmentes *metadata* végpontot hívja lefedettség-ellenőrzéshez; ellenőrizd az aktuális árazást)
3. Credentials › Create API key – **két külön kulcs**:
   - Böngészőkulcs → `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY`
     - Application restrictions: HTTP referrers – `http://localhost:3000/*`, élesben `https://<domain>/*`
     - API restrictions: csak Maps JavaScript API
   - Szerverkulcs → `GOOGLE_MAPS_SERVER_KEY`
     - API restrictions: csak Street View Static API
     - (Vercelen az IP nem fix, ezért IP-korlát helyett az API-korlát és a kvóta a védelem.)
4. Quotas: állíts napi felső korlátot (pl. Maps JavaScript API dynamic Street View: napi 500 betöltés kezdetnek).
5. Billing › Budgets & alerts: havi keret (pl. 10 USD) 50/90/100%-os értesítéssel.
6. Indítsd újra a szervert.

## Ellenőrzés
1. Moderálás › egy Street View-koordinátás kérdés › „Lefedettség ellenőrzése” → „Lefedettség megerősítve (panoráma: …)”.
2. Gyakorlás › Street View mód választható → a panorámán nincs cím- és útnévfelirat (szándékosan kikapcsolva).

## Felhasználási feltételek
A Street View képet csak a Google Maps JavaScript API-n keresztül jelenítjük meg (nem mentjük, nem vágjuk ki), a Google-logó és a jogi hivatkozások látszanak. Kiadás előtt olvasd el a Google Maps Platform Terms of Service aktuális változatát.
