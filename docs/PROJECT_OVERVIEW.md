> **Elavult (Phase 1.1 állapot).** Az aktuális információ: ARCHITECTURE.md és GEOTRAINER_MASTER_SPECIFICATION.md. Ez a fájl történeti referencia.

# Áttekintés
GeoGuessr Trainer: magyar nyelvű tanulóalkalmazás országok, vizuális és közlekedési jellemzők gyakorlásához. Első felhasználók: egy diák és egy tanár, külön fiókkal és külön statisztikával; később publikus.

Elsődleges tanulási referencia: https://www.plonkit.net/guide (a tartalom felhasználási feltételei és a képek licencei külön ellenőrzendők; tömeges másolás nincs, ellenőrizetlen tartalom nem kerül át).

**Phase 1** – MVP: auth, országok, tananyagok, gyakorlás, statisztika, alap admin.
**Phase 1.1** (ez a kiadás) – stabilizáció: RLS-javítások, használható admin (legördülők, atomi kérdésszerkesztő, képfeltöltés), kedvencek, megbízható válaszmentés, pontosabb statisztika, bővített tesztek, dokumentáció.
**Phase 2** – Plonkit-importer és tartalomfeltöltés (lásd `DEVELOPMENT_STATUS.md`).

Szerepkörök: `user` (alap) és `admin`. A tanár külön fiók, de ettől még `user`; adminná csak kézzel (SQL) tehető. Az admin tartalmat kezelhet, de más felhasználók gyakorlási adatait nem látja.
