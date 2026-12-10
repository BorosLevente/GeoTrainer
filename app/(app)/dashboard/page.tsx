import Link from "next/link";
import { ArrowRight, BookOpen, CalendarCheck, CheckCircle2, Circle, Flame, Rocket, RotateCcw, Sparkles } from "lucide-react";
import { Badge, Disclosure, EmptyState, PageHeader, ProgressBar, Stat, fmtDate, pct, secs } from "@/components/ui";
import { recommendationHref } from "@/lib/engine/recommendations";
import { modeTitle } from "@/lib/practice/modes";
import { getCtx } from "@/lib/server/auth/session";
import { loadInsights } from "@/lib/server/services/insights";
import { recentSessions } from "@/lib/server/services/practice";

export const metadata = { title: "Áttekintés" };

export default async function Page() {
  const ctx = await getCtx();
  const [ins, recent] = await Promise.all([loadInsights(ctx), recentSessions(ctx, 6)]);
  const o = ins.analytics.overview;
  const has = o.total > 0;
  const name = (id: string) => ins.countryNames[id]?.name ?? "Ismeretlen";
  // kezdő lépések: csak ténylegesen ellenőrizhető állapotok kapnak pipát
  const steps = [
    { done: o.total > 0, title: "Játszd le az első kört", text: "10 rövid kérdés, bármelyik módban. Minden válasz után megmutatjuk a helyes megoldást.", href: "/practice", cta: "Kör indítása" },
    { done: o.sessions >= 3, title: "Teljesíts 3 kört", text: "Ennyi válaszból már látszik, mi megy jól és mi nem – az ajánlások ettől lesznek személyre szabottak.", href: "/practice", cta: "Gyakorlás" },
    { done: !ctx.viewer!.isGuest, title: "Hozz létre fiókot", text: "Így az eredményeid megmaradnak, és más eszközön is eléred őket. A vendégként gyűjtött haladás átkerül.", href: "/register", cta: "Regisztráció" }
  ];
  const doneSteps = steps.filter((x) => x.done).length;
  const weak = ins.analytics.countryMastery.filter((m) => m.score !== null).sort((a, b) => (a.score ?? 0) - (b.score ?? 0)).slice(0, 5);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Áttekintés" title={`Szia, ${ctx.viewer!.displayName}!`} description={has ? "Itt látod, hol tartasz és mit érdemes most gyakorolni." : "Kezdj egy rövid körrel – utána személyre szabott ajánlásokat kapsz."}
        actions={<Link href="/practice" className="btn btn-primary"><Sparkles size={16} aria-hidden /> Gyakorlás most</Link>} />

      {doneSteps < steps.length && (
        <Disclosure defaultOpen icon={<Rocket size={18} className="text-accent" aria-hidden />}
          title={<span className="flex flex-wrap items-center gap-x-3 gap-y-1">Első lépések <span className="text-xs font-normal text-mute">{doneSteps} / {steps.length} kész</span></span>}>
          <div className="mb-4 max-w-xs"><ProgressBar value={doneSteps / steps.length} label="Első lépések" /></div>
          <ol className="grid gap-3 md:grid-cols-3">
            {steps.map((st) => (
              <li key={st.title} className={`rounded-xl border p-4 transition ${st.done ? "border-ok/30 bg-ok/5" : "border-line bg-bg/40 hover:border-brand/40"}`}>
                <p className="flex items-center gap-2 font-medium text-ink">{st.done ? <CheckCircle2 size={18} className="text-ok" aria-label="Kész" /> : <Circle size={18} className="text-mute" aria-label="Hátravan" />}{st.title}</p>
                <p className="mt-1 text-sm">{st.text}</p>
                {!st.done && <Link href={st.href} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">{st.cta} <ArrowRight size={14} aria-hidden /></Link>}
              </li>
            ))}
          </ol>
          <p className="mt-4 flex items-center gap-2 text-xs"><BookOpen size={14} className="text-brand" aria-hidden /> Tipp: a <Link href="/lessons" className="text-brand hover:underline">Tananyagok</Link> és az <Link href="/countries" className="text-brand hover:underline">Országok</Link> oldalon kérdések nélkül is tanulhatsz.</p>
        </Disclosure>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Pontosság" value={has ? pct(o.accuracy) : "–"} hint={has ? `${o.correct} / ${o.total} helyes` : "Még nincs válasz"} tone={has ? (o.accuracy >= 0.7 ? "ok" : o.accuracy < 0.4 ? "bad" : "brand") : undefined} />
        <Stat label="Esedékes ismétlés" value={ins.dueCount} hint={<Link href="/practice?mode=mistakes" className="text-brand hover:underline">Ismétlés indítása →</Link>} />
        <Stat label="Gyakorlási körök" value={o.sessions} hint={has ? `Átlagos válaszidő: ${secs(o.avgTimeMs)}` : undefined} />
        {ins.game ? (
          <div className="card">
            <p className="text-xs uppercase tracking-wide text-mute">Szint {ins.game.level.level}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{ins.game.xp} XP</p>
            <div className="mt-2"><ProgressBar value={ins.game.level.progress} label="Szint-előrehaladás" /></div>
            <p className="mt-2 flex items-center gap-1 text-xs text-mute"><Flame size={14} className="text-amber-400" aria-hidden /> {ins.game.streak.current} napos sorozat</p>
          </div>
        ) : <Stat label="Még nem látott kérdés" value={ins.unseenCount} />}
      </div>

      <section aria-labelledby="rec-h">
        <h2 id="rec-h" className="mb-3 text-lg font-semibold">Ajánlott következő lépések</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {ins.recommendations.map((r) => (
            <Link key={r.key} href={recommendationHref(r)} className="card card-hover group flex items-start justify-between gap-3">
              <div><p className="font-medium">{r.title}</p><p className="mt-1 text-sm text-mute">{r.reason}</p><p className="mt-2 text-xs text-brand">{modeTitle(r.mode)}</p></div>
              <ArrowRight className="mt-1 shrink-0 text-mute transition-transform group-hover:translate-x-1 group-hover:text-brand" size={18} aria-hidden />
            </Link>
          ))}
        </div>
      </section>

      {ins.game?.daily.available && (
        <section className="card flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><CalendarCheck className="text-accent" aria-hidden /><div><p className="font-medium">Napi kihívás</p><p className="text-sm text-mute">{ins.game.daily.completedToday ? "A mai kihívást már teljesítetted. Holnap új jön!" : "5 kérdés – ma mindenki ugyanazt kapja."}</p></div></div>
          {!ins.game.daily.completedToday && <Link href="/practice?mode=daily&autostart=1" className="btn btn-primary">Indítás</Link>}
        </section>
      )}

      {has ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card">
            <h2 className="mb-3 font-semibold">Fejlesztendő országok</h2>
            {weak.length ? <ul className="space-y-3 text-sm">{weak.map((m) => (
              <li key={m.key}><div className="mb-1 flex justify-between"><Link href={`/countries/${ins.countryNames[m.key]?.iso2 ?? ""}`} className="hover:text-brand">{name(m.key)}</Link><span className="text-mute">{m.level} · {m.total} válasz</span></div><ProgressBar value={m.score ?? 0} label={`${name(m.key)} tudásszint`} /></li>
            ))}</ul> : <p className="text-sm text-mute">Országonként legalább 3 válasz kell a tudásszinthez.</p>}
          </section>
          <section className="card">
            <h2 className="mb-3 font-semibold">Gyakran összekevert</h2>
            {ins.analytics.confusions.length ? <ul className="space-y-2 text-sm">{ins.analytics.confusions.slice(0, 5).map((c) => (
              <li key={c.expected + c.chosen} className="flex items-center justify-between gap-2"><span>{name(c.expected)} → <span className="text-bad">{name(c.chosen)}</span></span>
                <Link className="text-xs text-brand hover:underline" href={`/practice?mode=compare&countryIds=${c.expected},${c.chosen}`}>{c.count}× · gyakorlás</Link></li>
            ))}</ul> : <p className="text-sm text-mute">Még nincs összekeverési minta. Szép munka!</p>}
          </section>
        </div>
      ) : (
        <EmptyState icon={<RotateCcw />} title="Még nincs elmentett válaszod" action={<Link href="/practice" className="btn btn-primary">Első kör indítása</Link>}>
          A statisztikák kizárólag a ténylegesen megadott válaszaidból készülnek – nincs kitalált adat.
        </EmptyState>
      )}

      {recent.length > 0 && (
        <section className="card">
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
