import Link from "next/link";
import { ArrowRight, BarChart3, Brain, Check, CircleHelp, Compass, GraduationCap, Map, MousePointerClick, ShieldCheck, Target, Timer, Users } from "lucide-react";
import { TryQuiz } from "@/components/landing/TryQuiz";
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
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-6">
          <Link href="/" className="group flex items-center gap-2.5 font-display text-lg font-bold tracking-tight">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent text-slate-950 shadow-neon transition-transform duration-300 group-hover:rotate-12"><Compass size={19} aria-hidden /></span>
            <span>Geo<span className="text-brand">Trainer</span></span>
          </Link>
          <nav className="flex items-center gap-2" aria-label="Fiók">
            <a href="#probald" className="btn btn-ghost hidden md:inline-flex">Kipróbálom</a>
            <a href="#hogyan" className="btn btn-ghost hidden md:inline-flex">Hogyan működik?</a>
            <a href="#gyik" className="btn btn-ghost hidden md:inline-flex">GYIK</a>
            {viewer ? <Link href="/dashboard" className="btn btn-primary">Tovább az alkalmazásba</Link> : <><Link href="/login" className="btn">{hu.auth.login}</Link><Link href="/register" className="btn btn-primary">{hu.auth.register}</Link></>}
          </nav>
        </div>
      </ScrollHeader>

      <main id="main">
        {/* nyitó: középre zárt cím a nagy, forgó földgömb előtt */}
        <section className="relative isolate overflow-hidden px-4 pb-16 pt-14 text-center md:pb-24 md:pt-20">
          <Globe className="pointer-events-none absolute left-1/2 top-1/2 -z-10 w-[min(900px,140vw)] -translate-x-1/2 -translate-y-[38%] opacity-60" />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-bg to-transparent" aria-hidden />
          <div className="mx-auto max-w-4xl animate-page-in">
            <p className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-bg/60 px-4 py-1.5 text-xs text-brand backdrop-blur"><span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_10px_2px_rgba(61,255,168,.7)]" aria-hidden />Ingyenes, magyar nyelvű földrajzi tréner</p>
            <h1 className="text-5xl font-bold leading-[1.02] tracking-tight md:text-7xl">Ismerd fel a világot<br /><span className="neon-text">egy pillantásból.</span></h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-mute">{hu.tagline} Rendszámok, domainek, írásrendszerek, régiók – rövid, változatos körökben, okos ismétléssel.</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link href={startHref} className="btn btn-primary group px-7 py-3.5 text-base">Gyakorlás indítása <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden /></Link>
              <a href="#probald" className="btn bg-bg/60 px-7 py-3.5 text-base backdrop-blur">Kipróbálom regisztráció nélkül</a>
            </div>
            {stats && (
              <dl className="mx-auto mt-12 flex max-w-lg flex-wrap justify-center gap-x-10 gap-y-4">
                <div><dd className="font-display text-3xl font-bold tabular-nums text-brand">{stats.questions}</dd><dt className="text-xs text-mute">ellenőrzött kérdés</dt></div>
                <div><dd className="font-display text-3xl font-bold tabular-nums text-accent">{stats.countries}</dd><dt className="text-xs text-mute">ország</dt></div>
                <div><dd className="font-display text-3xl font-bold tabular-nums text-violet">7</dd><dt className="text-xs text-mute">gyakorlási mód</dt></div>
              </dl>
            )}
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4">
          {/* kipróbálható mini kvíz */}
          <section id="probald" className="grid scroll-mt-24 items-center gap-10 py-14 md:grid-cols-2" aria-labelledby="try-h">
            <div className="reveal">
              <p className="eyebrow mb-3">30 másodperc</p>
              <h2 id="try-h" className="text-3xl font-bold tracking-tight md:text-4xl">Így néz ki egy kör</h2>
              <p className="mt-4 text-mute">Válaszolj, és azonnal megtudod, mi a helyes – és miről ismerheted fel legközelebb. A valódi körökben a rendszer megjegyzi, mit tévesztettél el, és később visszahozza.</p>
              <ul className="mt-6 space-y-3 text-sm">
                {["Azonnali visszajelzés magyarázattal", "Minden tény forrással, moderálva", "Telefonon és gépen is kényelmes"].map((t) => (
                  <li key={t} className="flex items-center gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-accent/15 text-accent"><Check size={14} aria-hidden /></span>{t}</li>
                ))}
              </ul>
            </div>
            <div className="reveal"><TryQuiz startHref={startHref} /></div>
          </section>

          {/* funkciók: bento-rács */}
          <section className="py-14" aria-labelledby="feat-h">
            <div className="reveal mb-10 max-w-2xl"><p className="eyebrow mb-3">Funkciók</p><h2 id="feat-h" className="text-3xl font-bold tracking-tight md:text-4xl">Minden, ami a fejlődéshez kell – semmi, ami elvonja a figyelmet.</h2></div>
            <div className="grid gap-4 md:grid-cols-3">
              <article className="card card-hover reveal group md:col-span-2 md:row-span-2">
                <span className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand/25 to-accent/10 text-brand ring-1 ring-brand/30"><Map size={22} aria-hidden /></span>
                <h3 className="text-xl font-semibold">7 gyakorlási mód</h3>
                <p className="mt-2 max-w-lg text-mute">Válts a módok között aszerint, mire van kedved: gyors villámkérdések, térképes jelölés, szabad válasz vagy a hasonló országok célzott összehasonlítása.</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {["Nyomok alapján", "Összehasonlítás", "Hibák ismétlése", "Villámkérdések", "Szabad válasz", "Régiók", "Térképes jelölés"].map((m) => <span key={m} className="chip">{m}</span>)}
                </div>
              </article>
              {FEATURES.filter((f) => f.title !== "7 gyakorlási mód").map((f) => (
                <article key={f.title} className="card card-hover reveal group">
                  <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-panel2 text-brand ring-1 ring-line transition group-hover:ring-brand/40"><f.icon size={20} aria-hidden /></span>
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm text-mute">{f.text}</p>
                </article>
              ))}
            </div>
          </section>

          {/* lépések idővonalon */}
          <section id="hogyan" className="scroll-mt-24 py-14" aria-labelledby="how-h">
            <div className="reveal mb-10 text-center"><p className="eyebrow mb-3">3 lépés</p><h2 id="how-h" className="text-3xl font-bold tracking-tight md:text-4xl">Hogyan működik?</h2></div>
            <ol className="relative grid gap-8 md:grid-cols-3">
              <div className="absolute left-[16.6%] right-[16.6%] top-6 hidden h-px bg-gradient-to-r from-brand/0 via-brand/50 to-brand/0 md:block" aria-hidden />
              {STEPS.map((s, i) => (
                <li key={s.title} className="reveal relative text-center">
                  <span className="relative mx-auto mb-5 grid h-12 w-12 place-items-center rounded-full border border-brand/40 bg-bg font-display font-bold text-brand shadow-neon">{i + 1}</span>
                  <h3 className="flex items-center justify-center gap-2 font-semibold"><s.icon size={18} className="text-accent" aria-hidden />{s.title}</h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm text-mute">{s.text}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* GYIK: két hasáb */}
          <section id="gyik" className="grid scroll-mt-24 gap-10 py-14 md:grid-cols-[1fr_1.6fr]" aria-labelledby="faq-h">
            <div className="reveal">
              <p className="eyebrow mb-3">GYIK</p>
              <h2 id="faq-h" className="text-3xl font-bold tracking-tight md:text-4xl">Gyakori kérdések</h2>
              <p className="mt-4 text-mute">Nem találod a választ? A tanulási asszisztens a tananyag alapján segít, bejelentkezés után.</p>
            </div>
            <div className="space-y-3">
              {FAQ.map((f, i) => <div key={f.q} className="reveal"><Disclosure title={f.q} defaultOpen={i === 0} icon={<CircleHelp size={18} className="text-brand" aria-hidden />}>{f.a}</Disclosure></div>)}
            </div>
          </section>

          <section className="reveal py-14">
            <div className="card glow-border relative flex flex-col items-center gap-5 overflow-hidden px-6 py-14 text-center md:py-20">
              <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[36rem] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl" aria-hidden />
              <h2 className="relative text-3xl font-bold tracking-tight md:text-5xl">Készen állsz az első körre?</h2>
              <p className="relative max-w-xl text-mute">Pár perc az egész, és utána már személyre szabott ajánlásokat kapsz.</p>
              <div className="relative flex flex-wrap justify-center gap-3">
                <Link href={startHref} className="btn btn-primary px-7 py-3.5 text-base">Indulás most</Link>
                <Link href={viewer ? "/submit" : "/register"} className="btn px-7 py-3.5 text-base"><Users size={18} aria-hidden /> Kérdést küldök be</Link>
              </div>
            </div>
          </section>
        </div>
      </main>
      <footer className="mt-8 border-t border-line/70 py-8 text-center text-xs text-mute">
        <Link href="/legal/privacy" className="hover:text-brand">Adatvédelem</Link> · <Link href="/legal/terms" className="hover:text-brand">Felhasználási feltételek</Link> · A GeoTrainer független projekt, nem kapcsolódik a GeoGuessr AB-hez.
      </footer>
    </div>
  );
}
