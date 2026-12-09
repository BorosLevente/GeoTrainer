import { Notice } from "@/components/Notice";
import { GroupChart, ProgressChart } from "@/components/StatsView";
import { loadAttempts, loadCatalog } from "@/lib/data";
import { accuracy, avgTimeMs, confusedPairs, countryStats, groupStats, progressByDay, sessionCount } from "@/lib/practice/stats";

export default async function Page() {
  const [{ attempts, error: e1 }, { countries, categories, error: e2 }] = await Promise.all([loadAttempts(), loadCatalog()]);
  const loadError = e1 ?? e2;
  const h1 = <h1 className="mb-6 text-2xl font-semibold">Statisztikák</h1>;
  if (loadError) return <>{h1}<Notice kind="error">{loadError}</Notice></>;
  if (!attempts.length) return <>{h1}<div className="card text-sm text-mute">Még nincs elmentett válaszod. Indíts egy gyakorlást, és itt megjelennek az eredményeid.</div></>;
  const cName = new Map(countries.map((c) => [c.id, c.name_hu])); const kName = new Map(categories.map((c) => [c.id, c.name_hu]));
  const { byCountry, multi } = countryStats(attempts);
  const countryRows = byCountry.map((g) => ({ ...g, name: cName.get(g.key) ?? "Ismeretlen" }));
  const byCat = groupStats(attempts, (a) => a.category_id).map((g) => ({ ...g, name: kName.get(g.key) ?? "Ismeretlen" }));
  const pairs = confusedPairs(attempts, 10);
  return (
    <div className="space-y-6">
      {h1}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card"><p className="text-sm text-mute">Összesített pontosság</p><p className="text-3xl font-semibold text-brand">{Math.round(accuracy(attempts) * 100)}%</p></div>
        <div className="card"><p className="text-sm text-mute">Megválaszolt kérdések</p><p className="text-3xl font-semibold">{attempts.length}</p></div>
        <div className="card"><p className="text-sm text-mute">Gyakorlási alkalmak</p><p className="text-3xl font-semibold">{sessionCount(attempts)}</p></div>
        <div className="card"><p className="text-sm text-mute">Átlagos válaszidő</p><p className="text-3xl font-semibold">{(avgTimeMs(attempts) / 1000).toFixed(1)} mp</p></div>
      </div>
      <section className="card"><h2 className="mb-3 font-semibold">Időbeli fejlődés</h2><ProgressChart data={progressByDay(attempts)} /></section>
      {countryRows.length > 0 && <section className="card"><h2 className="mb-3 font-semibold">Országonként</h2><p className="mb-2 text-xs text-mute">Csak az egyértelműen egy országhoz tartozó kérdések számítanak ide.</p><GroupChart data={countryRows} /></section>}
      {multi.total > 0 && <section className="card"><h2 className="mb-1 font-semibold">Több országot érintő (összehasonlító) kérdések</h2><p className="text-sm text-mute">{multi.total} válasz · pontosság {Math.round(multi.accuracy * 100)}%. Ezeket nem soroljuk egyetlen országhoz.</p></section>}
      {byCat.length > 0 && <section className="card"><h2 className="mb-3 font-semibold">Kategóriánként</h2><GroupChart data={byCat} /></section>}
      <section className="card"><h2 className="mb-3 font-semibold">Gyakran összekevert országpárok</h2>
        {pairs.length === 0 ? <p className="text-sm text-mute">Még nincs elég adat.</p> :
          <ul className="space-y-1 text-sm">{pairs.map((p) => <li key={p.expected + p.chosen}>{cName.get(p.expected)} helyett {cName.get(p.chosen)} — {p.count}×</li>)}</ul>}</section>
    </div>
  );
}
