import Link from "next/link";
import { notFound } from "next/navigation";
import { ClueList } from "@/components/ClueList";
import { Badge, PageHeader, ProgressBar, pct } from "@/components/ui";
import { GuideView } from "@/components/guides/GuideView";
import { loadGuide } from "@/lib/guides";
import { getCtx } from "@/lib/server/auth/session";
import { loadComparisons, loadCountries, loadRegions } from "@/lib/server/services/catalog";
import { clueCards, countryOverview } from "@/lib/server/services/explore";

export default async function Page(props: { params: Promise<{ code: string }> }) {
  const params = await props.params;
  const ctx = await getCtx();
  const countries = await loadCountries(ctx.store);
  const c = countries.find((x) => x.iso2.toLowerCase() === params.code.toLowerCase());
  if (!c) notFound();
  const [{ clues, favorites }, regions, comparisons, overview, coverage, guide] = await Promise.all([
    clueCards(ctx, { country_id: c.id }), loadRegions(ctx.store, c.id), loadComparisons(ctx.store), countryOverview(ctx),
    ctx.store.list("coverage_records", { where: { country_id: c.id }, order: [{ col: "checked_at", asc: false }], limit: 1 }),
    loadGuide(c.iso2)
  ]);
  const me = overview.find((o) => o.id === c.id);
  const related = comparisons.filter((x) => x.country_a_id === c.id || x.country_b_id === c.id);
  const nameOf = (id: string) => countries.find((x) => x.id === id)?.name_hu ?? "?";
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={`${c.continent} · ${c.iso2}`} title={c.name_hu} description={c.name_en}
        actions={<>{(me?.questions ?? 0) > 0 && <Link href={`/practice?mode=clue&countryIds=${c.id}`} className="btn btn-primary">Gyakorlás</Link>}
          {regions.length > 0 && <Link href={`/practice?mode=region`} className="btn">Régiók gyakorlása</Link>}</>} />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card"><p className="text-xs uppercase tracking-wide text-mute">Tudásszinted</p><p className="mt-1 text-xl font-semibold">{me?.level ?? "nincs adat"}</p>
          {me?.score != null && <div className="mt-2"><ProgressBar value={me.score} label="Tudásszint" /><p className="mt-1 text-xs text-mute">{pct(me.score)} · {me.answers} válasz</p></div>}</div>
        <div className="card"><p className="text-xs uppercase tracking-wide text-mute">Jóváhagyott kérdések</p><p className="mt-1 text-xl font-semibold">{me?.questions ?? 0}</p>
          {(me?.questions ?? 0) < 3 && <p className="mt-1 text-xs text-mute">Kevés kérdés – <Link href="/submit" className="text-brand">küldj be újat</Link>.</p>}</div>
        <div className="card"><p className="text-xs uppercase tracking-wide text-mute">Street View lefedettség</p>
          <p className="mt-1 text-xl font-semibold">{{ official: "Hivatalos", partial: "Részleges", none: "Nincs", unknown: "Nem ellenőrzött" }[c.coverage_status]}</p>
          {coverage[0] && <p className="mt-1 text-xs text-mute">Módszer: {coverage[0].method}{coverage[0].notes ? ` · ${coverage[0].notes}` : ""}</p>}</div>
      </div>
      {related.length > 0 && (
        <section className="card"><h2 className="mb-2 font-semibold">Gyakran összetévesztett országok</h2>
          <div className="flex flex-wrap gap-2">{related.map((r) => { const other = r.country_a_id === c.id ? r.country_b_id : r.country_a_id; return <Link key={r.id} href={`/compare#${r.id}`} className="chip">{nameOf(other)} – {r.title}</Link>; })}</div></section>
      )}
      {regions.length > 0 && (
        <section className="card"><h2 className="mb-2 font-semibold">Régiók ({regions.length})</h2>
          <div className="flex flex-wrap gap-1.5">{regions.map((r) => <Badge key={r.id}>{r.name_hu}</Badge>)}</div></section>
      )}
      {guide && <section className="card"><h2 className="mb-4 text-2xl">Teljes országútmutató</h2><GuideView guide={guide} /></section>}
      <section><h2 className="mb-3 font-semibold">Gyors jegyek</h2><ClueList clues={clues} favoriteIds={favorites} emptyText="Ehhez az országhoz még nincs tananyag." /></section>
      {(c.source_url || c.license) && <p className="break-words text-xs text-mute">Adatforrás: {c.source_url ?? "–"} · Licenc: {c.license ?? "–"}</p>}
    </div>
  );
}
