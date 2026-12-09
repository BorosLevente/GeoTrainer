import Link from "next/link";
import { BarChart3, Brain, GraduationCap, Map, ShieldCheck, Sparkles, Timer, Users } from "lucide-react";
import { hu } from "@/lib/i18n/dictionaries";
import { getViewer } from "@/lib/server/auth/session";
import { getModeInfo } from "@/lib/server/config";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const FEATURES = [
  { icon: Brain, title: "Okos ismétlés", text: "A rendszer a hibáidból tanul: az elrontott és tippelt kérdések időzítve térnek vissza, ismétlődés nélkül." },
  { icon: Map, title: "8 gyakorlási mód", text: "Nyomok, összehasonlítás, villámkérdés, szabad válasz, régiók, térképes jelölés, hibák ismétlése és Street View." },
  { icon: BarChart3, title: "Valódi statisztikák", text: "Pontosság országonként, régiónként, kategóriánként; összekeverési párok, magabiztosság és fejlődési trend." },
  { icon: ShieldCheck, title: "Ellenőrzött tartalom", text: "Minden kérdés moderáláson megy át, forrással és bizonyossági szinttel. Nincs kitalált „tipp”." },
  { icon: GraduationCap, title: "Tanároknak", text: "Osztályok meghívókóddal, feladatkiosztás, eredmények és CSV-export – adatvédelmi korlátokkal." },
  { icon: Timer, title: "Kihívások", text: "Napi kihívás, XP, szintek és jelvények – kikapcsolható, és nem a tanulás rovására." }
];

export default async function Landing() {
  const [viewer, mode] = [await getViewer().catch(() => null), getModeInfo()];
  let stats: { questions: number; countries: number } | null = null;
  if (!mode.error) {
    try {
      const store = getStore();
      const [questions, countries] = await Promise.all([store.count("questions", { status: "approved" }), store.count("countries")]);
      stats = { questions, countries };
    } catch { stats = null; }
  }
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <span className="flex items-center gap-2 text-lg font-semibold"><span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent text-slate-950"><Sparkles size={16} aria-hidden /></span>{hu.appName}</span>
        <nav className="flex gap-2">
          {viewer ? <Link href="/dashboard" className="btn btn-primary">Tovább az alkalmazásba</Link> : <><Link href="/login" className="btn">{hu.auth.login}</Link><Link href="/register" className="btn btn-primary">{hu.auth.register}</Link></>}
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4">
        <section className="py-16 md:py-24">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-brand">Földrajzi felismerés-tréner</p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight md:text-6xl">Ismerd fel, hol vagy a világon – <span className="bg-gradient-to-r from-brand to-accent bg-clip-text text-transparent">tudatos gyakorlással.</span></h1>
          <p className="mt-5 max-w-2xl text-lg text-mute">{hu.tagline} Rendszámok, domainek, írásrendszerek, régiók és még sok más – rövid, változatos körökben.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={viewer ? "/practice" : "/login"} className="btn btn-primary px-6 py-3 text-base">Gyakorlás indítása</Link>
            {!viewer && <Link href="/register" className="btn px-6 py-3 text-base">Ingyenes fiók</Link>}
          </div>
          {stats && (
            <dl className="mt-10 flex flex-wrap gap-8 text-sm">
              <div><dt className="text-mute">Jóváhagyott kérdés</dt><dd className="text-2xl font-semibold tabular-nums">{stats.questions}</dd></div>
              <div><dt className="text-mute">Ország az adatbázisban</dt><dd className="text-2xl font-semibold tabular-nums">{stats.countries}</dd></div>
            </dl>
          )}
        </section>
        <section className="grid gap-4 pb-16 sm:grid-cols-2 lg:grid-cols-3" aria-label="Funkciók">
          {FEATURES.map((f) => (
            <article key={f.title} className="card card-hover">
              <f.icon className="mb-3 text-brand" aria-hidden />
              <h2 className="font-semibold">{f.title}</h2>
              <p className="mt-1 text-sm text-mute">{f.text}</p>
            </article>
          ))}
        </section>
        <section className="card mb-16 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3"><Users className="text-accent" aria-hidden /><p className="text-sm text-mute">Közösségi kérdésbeküldés moderálással – a GeoTrainer tartalma saját, forrásolt anyag, nem más oldalak másolata.</p></div>
          <Link href={viewer ? "/submit" : "/register"} className="btn">Kérdést küldök be</Link>
        </section>
      </main>
      <footer className="border-t border-line py-6 text-center text-xs text-mute">
        <Link href="/legal/privacy" className="hover:text-brand">Adatvédelem</Link> · <Link href="/legal/terms" className="hover:text-brand">Felhasználási feltételek</Link> · A GeoTrainer független projekt, nem kapcsolódik a GeoGuessr AB-hez.
      </footer>
    </div>
  );
}
