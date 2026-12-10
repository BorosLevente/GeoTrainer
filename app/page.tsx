import Link from "next/link";
import { ArrowRight, BarChart3, Brain, CircleHelp, Compass, GraduationCap, Map, MousePointerClick, ShieldCheck, Target, Timer, Users } from "lucide-react";
import { Globe } from "@/components/motion/Globe";
import { ScrollHeader } from "@/components/motion/ScrollHeader";
import { Disclosure } from "@/components/ui";
import { hu } from "@/lib/i18n/dictionaries";
import { getViewer } from "@/lib/server/auth/session";
import { getModeInfo } from "@/lib/server/config";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const FEATURES = [
  { icon: Brain, title: "Okos ismétlés", text: "A rendszer a hibáidból tanul: az elrontott és tippelt kérdések időzítve térnek vissza, ismétlődés nélkül." },
  { icon: Map, title: "7 gyakorlási mód", text: "Nyomok, összehasonlítás, villámkérdés, szabad válasz, régiók, térképes jelölés és a hibák ismétlése." },
  { icon: BarChart3, title: "Valódi statisztikák", text: "Pontosság országonként, régiónként, kategóriánként; összekeverési párok, magabiztosság és fejlődési trend." },
  { icon: ShieldCheck, title: "Ellenőrzött tartalom", text: "Minden kérdés moderáláson megy át, forrással és bizonyossági szinttel. Nincs kitalált „tipp”." },
  { icon: GraduationCap, title: "Tanároknak", text: "Osztályok meghívókóddal, feladatkiosztás, eredmények és CSV-export – adatvédelmi korlátokkal." },
  { icon: Timer, title: "Kihívások", text: "Napi kihívás, XP, szintek és jelvények – kikapcsolható, és nem a tanulás rovására." }
];

const STEPS = [
  { icon: MousePointerClick, title: "Indíts egy kört", text: "Regisztráció nélkül, vendégként is: válassz módot, és 10 kérdéssel már kezdheted." },
  { icon: Target, title: "Tippelj és tanulj", text: "Minden válasz után azonnal látod, mi a helyes, és miről lehet felismerni legközelebb." },
  { icon: Compass, title: "Kövesd a fejlődésed", text: "A rendszer megmutatja a gyenge pontjaidat, és ezekből állít össze célzott köröket." }
];

const FAQ = [
  { q: "Kell fiók a használathoz?", a: "Nem. Vendégként azonnal gyakorolhatsz. Ha fiókot hozol létre, az eredményeid megmaradnak, és más eszközön is eléred őket – a vendégként gyűjtött haladás átkerül." },
  { q: "Ingyenes?", a: "Igen, a GeoTrainer ingyenesen használható." },
  { q: "Honnan származnak a kérdések?", a: "Saját megfogalmazású, nyilvános forrásokra (pl. ISO, ENSZ, IANA) hivatkozó tények. Minden kérdés moderáláson megy át, és látod a forrását." },
  { q: "Hogyan működik az okos ismétlés?", a: "Az elrontott vagy bizonytalanul eltalált kérdések egyre nagyobb időközönként térnek vissza, amíg biztosan nem tudod őket. A „Hibák ismétlése” mód ezeket gyűjti össze." },
  { q: "Használható osztályban?", a: "Igen. Tanárként osztályt hozhatsz létre meghívókóddal, feladatot oszthatsz ki, és láthatod a diákok eredményeit." }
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
  const startHref = viewer ? "/practice" : "/login";
  return (
    <div className="min-h-screen overflow-x-clip">
      <ScrollHeader>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="group flex items-center gap-2.5 font-display text-lg font-bold tracking-tight">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent text-slate-950 shadow-neon transition-transform duration-300 group-hover:rotate-12"><Compass size={19} aria-hidden /></span>
            <span>Geo<span className="text-brand">Trainer</span></span>
          </Link>
          <nav className="flex items-center gap-2" aria-label="Fiók">
            <a href="#hogyan" className="btn btn-ghost hidden md:inline-flex">Hogyan működik?</a>
            <a href="#gyik" className="btn btn-ghost hidden md:inline-flex">GYIK</a>
            {viewer ? <Link href="/dashboard" className="btn btn-primary">Tovább az alkalmazásba</Link> : <><Link href="/login" className="btn">{hu.auth.login}</Link><Link href="/register" className="btn btn-primary">{hu.auth.register}</Link></>}
          </nav>
        </div>
      </ScrollHeader>

      <main id="main" className="mx-auto max-w-6xl px-4">
        <section className="grid items-center gap-10 py-12 md:grid-cols-[1.15fr_1fr] md:py-20">
          <div className="animate-page-in">
            <p className="eyebrow mb-4">Földrajzi felismerés-tréner</p>
            <h1 className="text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">Ismerd fel, hol vagy a világon – <span className="neon-text">tudatos gyakorlással.</span></h1>
            <p className="mt-5 max-w-xl text-lg text-mute">{hu.tagline} Rendszámok, domainek, írásrendszerek, régiók és még sok más – rövid, változatos körökben.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={startHref} className="btn btn-primary group px-6 py-3 text-base">Gyakorlás indítása <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden /></Link>
              {!viewer && <Link href="/register" className="btn px-6 py-3 text-base">Ingyenes fiók</Link>}
            </div>
            {!viewer && <p className="mt-3 text-xs text-mute">Regisztráció nélkül is kipróbálhatod – a bejelentkezési oldalon válaszd a „Folytatás vendégként” gombot.</p>}
            {stats && (
              <dl className="mt-10 grid max-w-md grid-cols-2 gap-4 text-sm">
                <div className="card py-4"><dt className="text-mute">Jóváhagyott kérdés</dt><dd className="font-display text-3xl font-bold tabular-nums text-brand">{stats.questions}</dd></div>
                <div className="card py-4"><dt className="text-mute">Ország az adatbázisban</dt><dd className="font-display text-3xl font-bold tabular-nums text-accent">{stats.countries}</dd></div>
              </dl>
            )}
          </div>
          <Globe className="mx-auto w-full max-w-[460px]" />
        </section>

        <section id="hogyan" className="scroll-mt-24 py-12" aria-labelledby="how-h">
          <div className="reveal mb-8 text-center"><p className="eyebrow mb-2">3 lépés</p><h2 id="how-h" className="text-3xl font-bold tracking-tight">Hogyan működik?</h2></div>
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="card card-hover reveal">
                <div className="mb-4 flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/30"><s.icon size={20} aria-hidden /></span>
                  <span className="font-display text-4xl font-bold text-line" aria-hidden>0{i + 1}</span>
                </div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-mute">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="py-12" aria-labelledby="feat-h">
          <div className="reveal mb-8 text-center"><p className="eyebrow mb-2">Funkciók</p><h2 id="feat-h" className="text-3xl font-bold tracking-tight">Minden, ami a fejlődéshez kell</h2></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="card card-hover reveal group">
                <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand/20 to-accent/10 text-brand ring-1 ring-brand/30 transition group-hover:shadow-neon"><f.icon size={20} aria-hidden /></span>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-mute">{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="gyik" className="scroll-mt-24 py-12" aria-labelledby="faq-h">
          <div className="reveal mb-8 text-center"><p className="eyebrow mb-2">GYIK</p><h2 id="faq-h" className="text-3xl font-bold tracking-tight">Gyakori kérdések</h2></div>
          <div className="mx-auto max-w-3xl space-y-3">
            {FAQ.map((f, i) => <div key={f.q} className="reveal"><Disclosure title={f.q} defaultOpen={i === 0} icon={<CircleHelp size={18} className="text-brand" aria-hidden />}>{f.a}</Disclosure></div>)}
          </div>
        </section>

        <section className="reveal py-12">
          <div className="card glow-border flex flex-col items-center gap-5 overflow-hidden px-6 py-12 text-center md:py-16">
            <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[36rem] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl" aria-hidden />
            <h2 className="relative text-3xl font-bold tracking-tight md:text-4xl">Készen állsz az első körre?</h2>
            <p className="relative max-w-xl text-mute">Pár perc az egész, és utána már személyre szabott ajánlásokat kapsz.</p>
            <div className="relative flex flex-wrap justify-center gap-3">
              <Link href={startHref} className="btn btn-primary px-6 py-3 text-base">Indulás most</Link>
              <Link href={viewer ? "/submit" : "/register"} className="btn px-6 py-3 text-base"><Users size={18} aria-hidden /> Kérdést küldök be</Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="mt-8 border-t border-line/70 py-8 text-center text-xs text-mute">
        <Link href="/legal/privacy" className="hover:text-brand">Adatvédelem</Link> · <Link href="/legal/terms" className="hover:text-brand">Felhasználási feltételek</Link> · A GeoTrainer független projekt, nem kapcsolódik a GeoGuessr AB-hez.
      </footer>
    </div>
  );
}
