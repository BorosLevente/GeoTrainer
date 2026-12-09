/** A 8 gyakorlási mód leírása a felülethez (Master Spec 5). A szerveroldali logika: lib/server/services/practice.ts. */
export interface ModeInfo { key: string; title: string; description: string; icon: string; needsMaps?: boolean; needsCountries?: number }
export const MODE_INFO: ModeInfo[] = [
  { key: "clue", title: "Nyomok alapján", description: "Rendszám, domain, hívószám, írásrendszer és más ellenőrzött nyomok – vegyes kérdéstípusokkal.", icon: "Search" },
  { key: "compare", title: "Összehasonlítás", description: "Két vagy több hasonló ország elkülönítése. Csak a kiválasztott országok közül választhatsz.", icon: "Scale", needsCountries: 2 },
  { key: "mistakes", title: "Hibák ismétlése", description: "Esedékes, elrontott és tippelt kérdések a tanulási ütemterv szerint.", icon: "RotateCcw" },
  { key: "lightning", title: "Villámkérdések", description: "Rövid időkorlát kérdésenként. Az időtúllépés hibának számít.", icon: "Zap" },
  { key: "free_text", title: "Szabad válasz", description: "Gépeld be az ország vagy régió nevét. Kisebb elírást elfogadunk, ha egyértelmű.", icon: "Keyboard" },
  { key: "region", title: "Régiók", description: "Megyék, tartományok, szövetségi államok felismerése egy országon belül.", icon: "Layers" },
  { key: "map", title: "Térképes jelölés", description: "Jelöld meg a helyes országot a világtérképen (billentyűzettel listából is választhatsz).", icon: "MapPin" },
  { key: "image", title: "Képes / Street View", description: "Valódi Street View-nézet alapján tippelj. Google Maps API-kulcs szükséges.", icon: "Image", needsMaps: true }
];
export const modeTitle = (key: string) => (key === "daily" ? "Napi kihívás" : key === "assignment" ? "Osztályfeladat" : MODE_INFO.find((m) => m.key === key)?.title ?? key);
