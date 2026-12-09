> **Elavult (Phase 1.1 állapot).** Az aktuális információ: ARCHITECTURE.md és GEOTRAINER_MASTER_SPECIFICATION.md. Ez a fájl történeti referencia.

# Dizájn
Sötét téma: háttér #0f1218, panel #171c25/#1e2430, vonal #2a3242, szöveg #e6eaf2, kiemelés kék #38bdf8 és cián #22d3ee, siker #34d399, hiba #f87171. Betűtípus: Manrope (next/font). Közös osztályok a `globals.css`-ben: card, btn, btn-primary, input, chip/chip-on, label, err. Asztalon oldalsáv, mobilon vízszintesen görgethető alsó navigáció. Csökkentett mozgás tiszteletben tartva.

## Visszajelzések (Phase 1.1)
`components/Notice.tsx`: egységes üzenetdoboz – `error` (role="alert", piros keret), `success` (zöld), `info` (semleges). Hibaüzenet mindig magyar és belső részletet nem tartalmaz.
- Betöltés: „Betöltés…” szöveg / `loading.tsx`; mentés közben gombfelirat „Mentés…” és letiltás.
- Üres állapot: magyarázó szöveg + következő lépés (link/gomb).
- Törlés: inline megerősítő panel (`role="alertdialog"`), piros „Végleges törlés” gomb, a következmény leírásával.
- Képek: `w-full h-auto` / `object-contain`, alt szöveg kötelező az adminban; űrlapmezők teljes szélességűek mobilon, 2–3 oszlop asztalon (`md:`).
