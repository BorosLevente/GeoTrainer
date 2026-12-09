import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { AccuracyBars, type Point } from "@/components/stats/Charts";
import { TrendPanel } from "@/components/stats/TrendPanel";
import { Badge, EmptyState, PageHeader, ProgressBar, Stat, pct, secs } from "@/components/ui";
import type { Bucket, PeriodComparison } from "@/lib/engine/analytics";
import { modeTitle } from "@/lib/practice/modes";
import { getCtx } from "@/lib/server/auth/session";
import { loadInsights } from "@/lib/server/services/insights";

export const metadata = { title: "Statisztikák" };
const toPoints = (b: Bucket[], name: (k: string) => string): Point[] => b.map((x) => ({ label: name(x.key), accuracy: Math.round(x.accuracy * 100), total: x.total }));
const DIFF = ["", "Könnyű", "Közepes", "Nehéz"];

function Delta({ c, label }: { c: PeriodComparison; label: string }) {
  const d = c.accuracyDelta;
  return (
    <div className="card">
      <p className="text-xs uppercase tracking-wide text-mute">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{c.current.total ? pct(c.current.accuracy) : "–"}</p>
      <p className="mt-1 text-xs text-mute">
        {c.current.total} válasz · előző időszak: {c.previous.total ? pct(c.previous.accuracy) : "nincs adat"}
        {d !== null && <span className={d >= 0 ? " text-ok" : " text-bad"}> ({d >= 0 ? "+" : ""}{Math.round(d * 100)} százalékpont)</span>}
      </p>
    </div>
  );
}

export default async function Page() {
  const ctx = await getCtx();
  const ins = await loadInsights(ctx);
  const a = ins.analytics;
  if (!a.overview.total) {
    return (<><PageHeader title="Statisztikák" /><EmptyState icon={<BarChart3 />} title="Még nincs elmentett válaszod" action={<Link href="/practice" className="btn btn-primary">Gyakorlás indítása</Link>}>Itt csak a ténylegesen megadott válaszaidból számolt adatok jelennek meg.</EmptyState></>);
  }
  const cn = (id: string) => ins.countryNames[id]?.name ?? "Ismeretlen";
  const countries = [...a.byCountry].sort((x, y) => x.accuracy - y.accuracy);
  const trend = (t: typeof a.daily): Point[] => t.map((p) => ({ label: p.key, accuracy: Math.round(p.accuracy * 100), total: p.total }));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Statisztikák" title="A fejlődésed" description="Minden szám a tárolt válaszaidból számolódik (legfeljebb az utolsó 5000 válasz)." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Összesített pontosság" value={pct(a.overview.accuracy)} hint={`${a.overview.correct} / ${a.overview.total}`} tone="brand" />
        <Stat label="Átlagos válaszidő" value={secs(a.overview.avgTimeMs)} hint={a.overview.timeouts ? `${a.overview.timeouts} időtúllépés` : undefined} />
        <Delta c={a.week} label="Utolsó 7 nap" />
        <Delta c={a.month} label="Utolsó 30 nap" />
      </div>

      <section className="card"><h2 className="mb-3 font-semibold">Pontosság időben</h2>
        <TrendPanel day={trend(a.daily)} week={trend(a.weekly)} month={trend(a.monthly)} /></section>

      <div className="grid gap-4 lg:grid-cols-2">
        {a.byCategory.length > 0 && <section className="card"><h2 className="mb-3 font-semibold">Kategóriánként</h2><AccuracyBars data={toPoints(a.byCategory, (k) => ins.categoryNames[k] ?? "Egyéb")} label="Pontosság kategóriánként" /></section>}
        <section className="card"><h2 className="mb-3 font-semibold">Nehézség szerint</h2><AccuracyBars data={toPoints([...a.byDifficulty].sort((x, y) => x.key.localeCompare(y.key)), (k) => DIFF[Number(k)] ?? k)} label="Pontosság nehézség szerint" /></section>
        {a.byMode.length > 0 && <section className="card"><h2 className="mb-3 font-semibold">Módonként</h2><AccuracyBars data={toPoints(a.byMode, (k) => modeTitle(k))} label="Pontosság gyakorlási módonként" /></section>}
        <section className="card">
          <h2 className="mb-1 font-semibold">Magabiztosság és pontosság</h2>
          <p className="mb-3 text-xs text-mute">Mennyire egyezik az önértékelésed a valós eredménnyel.</p>
          {a.calibration.rows.some((r) => r.total) ? (
            <table className="table"><thead><tr><th>Jelölés</th><th>Válasz</th><th>Pontosság</th></tr></thead>
              <tbody>{a.calibration.rows.map((r) => <tr key={r.confidence}><td>{r.label}</td><td>{r.total}</td><td>{r.total ? pct(r.accuracy) : "–"}</td></tr>)}</tbody></table>
          ) : <p className="text-sm text-mute">Kapcsold be a magabiztosság jelölését a kör beállításainál.</p>}
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <Badge tone="warn">{a.calibration.luckyGuesses} szerencsés tipp</Badge>
            <Badge tone="bad">{a.calibration.overconfidentErrors} magabiztos tévedés</Badge>
          </div>
        </section>
      </div>

      <section className="card">
        <h2 className="mb-1 font-semibold">Országonként</h2>
        <p className="mb-3 text-xs text-mute">Csak az egyértelműen egy országhoz tartozó kérdések. Több országot érintő kérdések: {a.multiCountry.total ? `${pct(a.multiCountry.accuracy)} (${a.multiCountry.total} válasz)` : "nincs adat"}.</p>
        <div className="overflow-x-auto"><table className="table">
          <thead><tr><th>Ország</th><th>Válasz</th><th>Pontosság</th><th className="w-1/3">Tudásszint</th><th>Átl. idő</th></tr></thead>
          <tbody>{countries.map((b) => {
            const m = a.countryMastery.find((x) => x.key === b.key);
            return (
              <tr key={b.key}><td><Link className="hover:text-brand" href={`/countries/${ins.countryNames[b.key]?.iso2 ?? ""}`}>{cn(b.key)}</Link></td><td>{b.total}</td><td>{pct(b.accuracy)}</td>
                <td><div className="flex items-center gap-2"><ProgressBar value={m?.score ?? 0} label={`${cn(b.key)} tudásszint`} /><span className="w-20 shrink-0 text-xs text-mute">{m?.level}</span></div></td><td>{secs(b.avgTimeMs)}</td></tr>
            );
          })}</tbody>
        </table></div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-semibold">Összekeverési párok</h2>
          {a.confusions.length ? <ul className="space-y-2 text-sm">{a.confusions.map((c) => (
            <li key={c.expected + c.chosen} className="flex justify-between gap-2"><span>{cn(c.expected)} helyett <span className="text-bad">{cn(c.chosen)}</span></span><Link className="text-xs text-brand hover:underline" href={`/practice?mode=compare&countryIds=${c.expected},${c.chosen}`}>{c.count}× · gyakorlás</Link></li>
          ))}</ul> : <p className="text-sm text-mute">Nincs ismétlődő összekeverés.</p>}
        </section>
        <section className="card">
          <h2 className="mb-3 font-semibold">Régiók</h2>
          {a.byRegion.length ? <table className="table"><thead><tr><th>Régió</th><th>Válasz</th><th>Pontosság</th></tr></thead>
            <tbody>{[...a.byRegion].sort((x, y) => x.accuracy - y.accuracy).slice(0, 12).map((b) => <tr key={b.key}><td>{ins.regionNames[b.key] ?? "?"}</td><td>{b.total}</td><td>{pct(b.accuracy)}</td></tr>)}</tbody></table>
            : <p className="text-sm text-mute">Még nincs régiós válaszod. <Link href="/practice?mode=region" className="text-brand">Régió-kör indítása</Link></p>}
        </section>
      </div>
    </div>
  );
}
