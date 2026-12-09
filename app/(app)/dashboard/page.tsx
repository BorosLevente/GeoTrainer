import Link from "next/link";
import { Notice } from "@/components/Notice";
import { loadAttempts, loadCatalog } from "@/lib/data";
import { accuracy, avgTimeMs, confusedPairs, countryStats, groupStats, sessionCount, weakest } from "@/lib/practice/stats";

export default async function Page() {
  const [{ attempts, error: e1 }, { countries, categories, error: e2 }] = await Promise.all([loadAttempts(), loadCatalog()]);
  const loadError = e1 ?? e2;
  const cName = new Map(countries.map((c) => [c.id, c.name_hu])); const kName = new Map(categories.map((c) => [c.id, c.name_hu]));
  const { byCountry, multi } = countryStats(attempts);
  const wc = weakest(byCountry);
  const wk = weakest(groupStats(attempts, (a) => a.category_id));
  const pairs = confusedPairs(attempts, 3);
  const tile = (l: string, v: string) => (<div className="card"><p className="text-sm text-mute">{l}</p><p className="mt-1 text-2xl font-semibold">{v}</p></div>);
  const has = attempts.length > 0;
  const rec = wc[0] ? { href: `/practice?country=${wc[0].key}`, text: `${cName.get(wc[0].key) ?? "?"} gyakorlása` } : { href: "/practice", text: "Véletlenszerű gyakorlás indítása" };
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      {loadError && <Notice kind="error">{loadError}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tile("Összesített pontosság", has ? `${Math.round(accuracy(attempts) * 100)}%` : "–")}
        {tile("Megválaszolt kérdések", String(attempts.length))}
        {tile("Gyakorlási alkalmak", String(sessionCount(attempts)))}
        {tile("Átlagos válaszidő", has ? `${(avgTimeMs(attempts) / 1000).toFixed(1)} mp` : "–")}
      </div>
      {!has && !loadError && <div className="card text-sm text-mute">Még nincs elmentett válaszod. <Link href="/practice" className="text-brand">Indíts egy gyakorlást</Link>, és itt látod majd a fejlődésedet.</div>}
      {has && <div className="grid gap-4 lg:grid-cols-3">
        <section className="card"><h2 className="mb-2 font-semibold">Leggyengébb országok</h2>{wc.length ? <ul className="space-y-1 text-sm">{wc.map((g) => <li key={g.key}>{cName.get(g.key) ?? "Ismeretlen ország"} — {Math.round(g.accuracy * 100)}%</li>)}</ul> : <p className="text-sm text-mute">Nincs elég adat (országonként legalább 3 válasz kell).</p>}
          {multi.total > 0 && <p className="mt-2 text-xs text-mute">Több országot érintő kérdések külön: {Math.round(multi.accuracy * 100)}% ({multi.total} válasz).</p>}</section>
        <section className="card"><h2 className="mb-2 font-semibold">Leggyengébb kategóriák</h2>{wk.length ? <ul className="space-y-1 text-sm">{wk.map((g) => <li key={g.key}>{kName.get(g.key) ?? "Ismeretlen kategória"} — {Math.round(g.accuracy * 100)}%</li>)}</ul> : <p className="text-sm text-mute">Nincs elég adat.</p>}</section>
        <section className="card"><h2 className="mb-2 font-semibold">Gyakran összekevert</h2>{pairs.length ? <ul className="space-y-1 text-sm">{pairs.map((p) => <li key={p.expected + p.chosen}>{cName.get(p.expected)} ↔ {cName.get(p.chosen)} ({p.count}×)</li>)}</ul> : <p className="text-sm text-mute">Nincs elég adat.</p>}</section>
      </div>}
      <section className="card flex items-center justify-between gap-3"><div><h2 className="font-semibold">Ajánlott következő gyakorlás</h2><p className="text-sm text-mute">{rec.text}</p></div><Link href={rec.href} className="btn btn-primary">Indítás</Link></section>
      {has && <section className="card"><h2 className="mb-2 font-semibold">Legutóbbi eredmények</h2>
        <ul className="space-y-1 text-sm">{attempts.slice(0, 8).map((a, i) => <li key={i} className="flex justify-between"><span>{(a.question_country_ids?.length ?? 0) === 1 ? cName.get(a.question_country_ids![0]) ?? "Ország" : "Több ország"}</span><span className={a.is_correct ? "text-ok" : "text-bad"}>{a.is_correct ? "Helyes" : "Hibás"}</span></li>)}</ul></section>}
    </div>
  );
}
