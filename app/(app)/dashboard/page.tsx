import Link from "next/link";
import {
  ArrowRight, BookOpen, CalendarCheck, CheckCircle2, Circle, Flame, Keyboard, MapPin, RotateCcw, Search, Sparkles, Target, TrendingUp, Zap
} from "lucide-react";
import { Badge, ProgressBar, fmtDate, pct, secs } from "@/components/ui";
import { recommendationHref } from "@/lib/engine/recommendations";
import { modeTitle } from "@/lib/practice/modes";
import { getCtx } from "@/lib/server/auth/session";
import { loadInsights } from "@/lib/server/services/insights";
import { recentSessions } from "@/lib/server/services/practice";

export const metadata = { title: "Áttekintés" };

const QUICK = [
  { mode: "clue", label: "Vegyes kérdések", desc: "Bollard, oszlop, tábla, rendszám…", icon: Search, tone: "from-brand/25 to-brand/5 text-brand" },
  { mode: "lightning", label: "Villámkérdések", desc: "Gyors, időre", icon: Zap, tone: "from-amber-400/25 to-amber-400/5 text-amber-700" },
  { mode: "free_text", label: "Szabad válasz", desc: "Gépeld be a választ", icon: Keyboard, tone: "from-violet/25 to-violet/5 text-violet" },
  { mode: "map", label: "Térképes jelölés", desc: "Mutasd meg a térképen", icon: MapPin, tone: "from-accent/25 to-accent/5 text-accent" }
];

/** Kör alakú haladásjelző (SVG). */
function Ring({ value, label, children }: { value: number; label: string; children: React.ReactNode }) {
  const r = 42, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative grid h-28 w-28 shrink-0 place-items-center" role="img" aria-label={label}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="8" className="text-panel2" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="url(#ring-g)" strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)}
          style={{ transition: "stroke-dashoffset 1s ease-out" }} />
        <defs><linearGradient id="ring-g"><stop offset="0%" stopColor="#0f8b7d" /><stop offset="100%" stopColor="#2a6f9e" /></linearGradient></defs>
      </svg>
      <div className="text-center">{children}</div>
    </div>
  );
}

export default async function Page() {
  const ctx = await getCtx();
  const [ins, recent] = await Promise.all([loadInsights(ctx), recentSessions(ctx, 6)]);
  const o = ins.analytics.overview;
  const has = o.total > 0;
  const name = (id: string) => ins.countryNames[id]?.name ?? "Ismeretlen";
  const unfinished = recent.find((s) => !s.finished);
  // kezdő lépések: csak ténylegesen ellenőrizhető állapotok kapnak pipát
  const steps = [
    { done: o.total > 0, title: "Játszd le az első kört", href: "/practice", cta: "Kör indítása" },
    { done: o.sessions >= 3, title: "Teljesíts 3 kört", href: "/practice", cta: "Gyakorlás" },
    { done: !ctx.viewer!.isGuest, title: "Hozz létre fiókot", href: "/register", cta: "Regisztráció" }
  ];
  const doneSteps = steps.filter((x) => x.done).length;
  const weak = ins.analytics.countryMastery.filter((m) => m.score !== null).sort((a, b) => (a.score ?? 0) - (b.score ?? 0)).slice(0, 5);
  const hour = Number(new Intl.DateTimeFormat("hu-HU", { timeZone: "Europe/Budapest", hour: "numeric" }).format(ctx.now));
  const greet = hour < 10 ? "Jó reggelt" : hour < 18 ? "Szia" : "Jó estét";

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* nyitó blokk: üdvözlés + fő művelet + pontosság-gyűrű */}
      <section className="card glow-border relative overflow-hidden lg:col-span-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand/15 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-accent/10 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow mb-3">Áttekintés</p>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{greet}, {ctx.viewer!.displayName}!</h1>
            <p className="mt-2 max-w-md text-sm text-mute">{has ? "Itt látod, hol tartasz, és mit érdemes most gyakorolni." : "Kezdj egy rövid körrel – utána személyre szabott ajánlásokat kapsz."}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {unfinished
                ? <Link href={`/practice/${unfinished.id}`} className="btn btn-primary"><RotateCcw size={16} aria-hidden /> Kör folytatása</Link>
                : <Link href="/practice?mode=clue&autostart=1" className="btn btn-primary"><Sparkles size={16} aria-hidden /> Gyors kör indítása</Link>}
              <Link href="/campaign" className="btn">Kampány folytatása</Link>
              <Link href="/practice" className="btn">Mód választása</Link>
            </div>
          </div>
          <Ring value={has ? o.accuracy : 0} label={has ? `Pontosság: ${pct(o.accuracy)}` : "Még nincs válasz"}>
            <p className="font-display text-2xl font-bold tabular-nums">{has ? pct(o.accuracy) : "–"}</p>
            <p className="text-[10px] uppercase tracking-wider text-mute">pontosság</p>
          </Ring>
        </div>
      </section>

      {/* szint / sorozat */}
      <section className="card flex flex-col justify-between lg:col-span-4">
        {ins.game ? (
          <>
            <div className="flex items-start justify-between">
              <div><p className="text-xs uppercase tracking-wide text-mute">Szint</p><p className="font-display text-4xl font-bold">{ins.game.level.level}</p></div>
              <span className="flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-sm text-amber-700"><Flame size={15} aria-hidden /> {ins.game.streak.current} nap</span>
            </div>
            <div className="mt-4"><div className="mb-1.5 flex justify-between text-xs text-mute"><span>{ins.game.xp} XP</span><span>ma +{ins.game.todayXp} XP</span></div><ProgressBar value={ins.game.level.progress} label="Szint-előrehaladás" /></div>
          </>
        ) : (
          <div><p className="text-xs uppercase tracking-wide text-mute">Még nem látott kérdés</p><p className="font-display text-4xl font-bold">{ins.unseenCount}</p><p className="mt-2 text-sm text-mute">Ennyi új kérdés vár rád.</p></div>
        )}
        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-panel2/60 p-2"><p className="font-display text-lg font-bold tabular-nums">{o.sessions}</p><p className="text-[10px] text-mute">kör</p></div>
          <div className="rounded-xl bg-panel2/60 p-2"><p className="font-display text-lg font-bold tabular-nums">{o.total}</p><p className="text-[10px] text-mute">válasz</p></div>
          <Link href="/practice?mode=mistakes" className="rounded-xl bg-panel2/60 p-2 transition hover:bg-brand/10"><p className="font-display text-lg font-bold tabular-nums text-brand">{ins.dueCount}</p><p className="text-[10px] text-mute">ismétlés</p></Link>
        </div>
      </section>

      {/* első lépések */}
      {doneSteps < steps.length && (
        <section className="card lg:col-span-12" aria-labelledby="steps-h">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="steps-h" className="flex items-center gap-2 font-semibold"><Target size={18} className="text-accent" aria-hidden /> Első lépések <span className="text-xs font-normal text-mute">{doneSteps} / {steps.length} kész</span></h2>
            <div className="w-40"><ProgressBar value={doneSteps / steps.length} label="Első lépések" /></div>
          </div>
          <ol className="grid gap-2 md:grid-cols-3">
            {steps.map((st, i) => (
              <li key={st.title}>
                <Link href={st.href} className={`flex items-center gap-3 rounded-xl border p-3 transition ${st.done ? "pointer-events-none border-ok/30 bg-ok/5" : "border-line hover:border-brand/50 hover:bg-brand/5"}`} aria-disabled={st.done}>
                  {st.done ? <CheckCircle2 size={20} className="shrink-0 text-ok" aria-label="Kész" /> : <Circle size={20} className="shrink-0 text-mute" aria-label="Hátravan" />}
                  <span className="min-w-0 flex-1"><span className="block text-xs text-mute">{i + 1}. lépés</span><span className="block text-sm font-medium">{st.title}</span></span>
                  {!st.done && <span className="text-xs font-medium text-brand">{st.cta} →</span>}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* gyors indítás módonként */}
      <section className="lg:col-span-12" aria-labelledby="quick-h">
        <h2 id="quick-h" className="mb-3 font-semibold">Gyors indítás</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {QUICK.map((q) => (
            <Link key={q.mode} href={`/practice?mode=${q.mode}&autostart=1`} className="card card-hover group overflow-hidden p-4">
              <span className={`mb-3 grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${q.tone} ring-1 ring-white/10 transition-transform duration-300 group-hover:scale-110`}><q.icon size={20} aria-hidden /></span>
              <p className="font-medium">{q.label}</p>
              <p className="text-xs text-mute">{q.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ajánlások */}
      <section className="lg:col-span-8" aria-labelledby="rec-h">
        <h2 id="rec-h" className="mb-3 font-semibold">Ajánlott következő lépések</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {ins.recommendations.map((r) => (
            <Link key={r.key} href={recommendationHref(r)} className="card card-hover group flex items-start justify-between gap-3 p-4">
              <div><p className="text-xs font-medium text-brand">{modeTitle(r.mode)}</p><p className="mt-1 font-medium">{r.title}</p><p className="mt-1 text-sm text-mute">{r.reason}</p></div>
              <ArrowRight className="mt-1 shrink-0 text-mute transition-transform group-hover:translate-x-1 group-hover:text-brand" size={18} aria-hidden />
            </Link>
          ))}
        </div>
      </section>

      {/* napi kihívás + tipp */}
      <div className="flex flex-col gap-4 lg:col-span-4">
        {ins.game?.daily.available && (
          <section className="card overflow-hidden">
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent/15 blur-2xl" aria-hidden />
            <CalendarCheck className="mb-3 text-accent" aria-hidden />
            <p className="font-semibold">Napi kihívás</p>
            <p className="mt-1 text-sm text-mute">{ins.game.daily.completedToday ? "A mai kihívást már teljesítetted. Holnap új jön!" : "5 kérdés – ma mindenki ugyanazt kapja."}</p>
            {!ins.game.daily.completedToday && <Link href="/practice?mode=daily&autostart=1" className="btn btn-primary mt-4 w-full">Indítás</Link>}
          </section>
        )}
        <section className="card">
          <BookOpen className="mb-3 text-brand" aria-hidden />
          <p className="font-semibold">Tanulj kérdések nélkül</p>
          <p className="mt-1 text-sm text-mute">A tananyagokban és az ország-adatlapokon forrással ellátott felismerési nyomokat találsz.</p>
          <div className="mt-4 flex gap-2"><Link href="/lessons" className="btn flex-1">Tananyagok</Link><Link href="/countries" className="btn flex-1">Országok</Link></div>
        </section>
      </div>

      {has && (
        <>
          <section className="card lg:col-span-6">
            <h2 className="mb-4 flex items-center gap-2 font-semibold"><TrendingUp size={18} className="text-brand" aria-hidden /> Fejlesztendő országok</h2>
            {weak.length ? <ul className="space-y-3 text-sm">{weak.map((m) => (
              <li key={m.key}><div className="mb-1 flex justify-between"><Link href={`/countries/${ins.countryNames[m.key]?.iso2?.toLowerCase() ?? ""}`} className="hover:text-brand">{name(m.key)}</Link><span className="text-mute">{m.level} · {m.total} válasz</span></div><ProgressBar value={m.score ?? 0} label={`${name(m.key)} tudásszint`} /></li>
            ))}</ul> : <p className="text-sm text-mute">Országonként legalább 3 válasz kell a tudásszinthez.</p>}
          </section>
          <section className="card lg:col-span-6">
            <h2 className="mb-4 font-semibold">Gyakran összekevert</h2>
            {ins.analytics.confusions.length ? <ul className="space-y-2 text-sm">{ins.analytics.confusions.slice(0, 5).map((c) => (
              <li key={c.expected + c.chosen} className="flex items-center justify-between gap-2 rounded-xl bg-panel2/40 px-3 py-2"><span>{name(c.expected)} → <span className="text-bad">{name(c.chosen)}</span></span>
                <Link className="text-xs text-brand hover:underline" href={`/practice?mode=compare&countryIds=${c.expected},${c.chosen}`}>{c.count}× · gyakorlás</Link></li>
            ))}</ul> : <p className="text-sm text-mute">Még nincs összekeverési minta. Szép munka!</p>}
          </section>
        </>
      )}

      {recent.length > 0 && (
        <section className="card lg:col-span-12">
          <h2 className="mb-3 font-semibold">Legutóbbi körök</h2>
          <div className="overflow-x-auto"><table className="table">
            <thead><tr><th>Dátum</th><th>Mód</th><th>Eredmény</th><th>Átl. idő</th><th /></tr></thead>
            <tbody>{recent.map((s) => (
              <tr key={s.id}><td>{fmtDate(s.startedAt, true)}</td><td>{modeTitle(s.mode === "assignment" || s.mode === "daily" ? s.mode : s.baseMode)}</td>
                <td>{s.answered ? `${s.correct}/${s.answered}` : "–"} {!s.finished && <Badge tone="warn">folyamatban</Badge>}</td><td>{s.answered ? secs(s.avgTimeMs) : "–"}</td>
                <td className="text-right"><Link href={`/practice/${s.id}`} className="text-brand hover:underline">{s.finished ? "Megtekintés" : "Folytatás"}</Link></td></tr>
            ))}</tbody>
          </table></div>
        </section>
      )}
    </div>
  );
}
