/**
 * Felületi szövegek szótára. Elsődleges nyelv: magyar. Az angol fordítás a struktúra előkészítése (Master Spec 15):
 * új nyelv = új szótár ugyanazokkal a kulcsokkal. A tartalom (kérdések, magyarázatok) nyelve külön mező az adatbázisban.
 */
export const hu = {
  appName: "GeoTrainer",
  tagline: "Tanuld meg felismerni a világot – ellenőrzött nyomokkal, okos ismétléssel.",
  nav: {
    dashboard: "Áttekintés", practice: "Gyakorlás", stats: "Statisztikák", map: "Térkép", countries: "Országok", compare: "Összehasonlítás",
    lessons: "Tananyagok", favorites: "Kedvencek", challenges: "Kihívások", classes: "Osztályok", submit: "Kérdés beküldése",
    submissions: "Beküldéseim", moderation: "Moderálás", admin: "Adminisztráció", assistant: "Tanulási asszisztens", settings: "Beállítások",
    signOut: "Kijelentkezés", groupLearn: "Tanulás", groupExplore: "Felfedezés", groupCommunity: "Közösség", groupManage: "Kezelés"
  },
  common: {
    loading: "Betöltés…", retry: "Újrapróbálás", save: "Mentés", cancel: "Mégse", delete: "Törlés", edit: "Szerkesztés", back: "Vissza",
    start: "Indítás", next: "Következő", finish: "Befejezés", close: "Bezárás", search: "Keresés", none: "Nincs adat", guest: "Vendég",
    demoBanner: "Helyi demo mód: az adatok a gépeden, a .data mappában tárolódnak. Supabase, OAuth és Google Maps nélkül fut."
  },
  auth: {
    login: "Bejelentkezés", register: "Regisztráció", guest: "Folytatás vendégként", email: "E-mail-cím", password: "Jelszó", name: "Megjelenített név",
    forgot: "Elfelejtett jelszó", newAccount: "Új fiók létrehozása", haveAccount: "Van már fiókod? Bejelentkezés", google: "Folytatás Google-fiókkal", discord: "Folytatás Discorddal"
  }
};
export type Dictionary = typeof hu;

export const en: Dictionary = {
  appName: "GeoTrainer",
  tagline: "Learn to recognise the world – with verified clues and smart repetition.",
  nav: {
    dashboard: "Overview", practice: "Practice", stats: "Statistics", map: "Map", countries: "Countries", compare: "Compare",
    lessons: "Lessons", favorites: "Favourites", challenges: "Challenges", classes: "Classes", submit: "Submit a question",
    submissions: "My submissions", moderation: "Moderation", admin: "Administration", assistant: "Study assistant", settings: "Settings",
    signOut: "Sign out", groupLearn: "Learn", groupExplore: "Explore", groupCommunity: "Community", groupManage: "Manage"
  },
  common: {
    loading: "Loading…", retry: "Retry", save: "Save", cancel: "Cancel", delete: "Delete", edit: "Edit", back: "Back",
    start: "Start", next: "Next", finish: "Finish", close: "Close", search: "Search", none: "No data", guest: "Guest",
    demoBanner: "Local demo mode: data is stored on your machine in the .data folder. Runs without Supabase, OAuth and Google Maps."
  },
  auth: {
    login: "Sign in", register: "Sign up", guest: "Continue as guest", email: "Email", password: "Password", name: "Display name",
    forgot: "Forgot password", newAccount: "Create an account", haveAccount: "Already have an account? Sign in", google: "Continue with Google", discord: "Continue with Discord"
  }
};

export const dictionaries = { hu, en } as const;
export type Locale = keyof typeof dictionaries;
export const getDictionary = (locale: string | undefined): Dictionary => dictionaries[(locale as Locale) in dictionaries ? (locale as Locale) : "hu"];
