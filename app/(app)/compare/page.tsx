import Link from "next/link";
import { Scale } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth/session";
import { loadComparisons, loadCountries } from "@/lib/server/services/catalog";

export const metadata = { title: "Összehasonlítás" };
export default async function Page() {
  const ctx = await getCtx();
  const [comparisons, countries] = await Promise.all([loadComparisons(ctx.store), loadCountries(ctx.store)]);
  const c = (id: string) => countries.find((x) => x.id === id);
  return (
    <>
      <PageHeader eyebrow="Felfedezés" title="Összetéveszthető országok" description="Ellenőrzött különbségek egymás mellett. Az összehasonlító kör csak a két ország közül kérdez."
        actions={<Link href="/practice?mode=compare" className="btn btn-primary">Saját párosítás</Link>} />
      {!comparisons.length ? <EmptyState icon={<Scale />} title="Még nincs összehasonlítás" /> : (
        <div className="space-y-4">
          {comparisons.map((x) => {
            const a = c(x.country_a_id), b = c(x.country_b_id);
            return (
              <section key={x.id} id={x.id} className="card scroll-mt-6">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                  <div><h2 className="text-lg font-semibold">{x.title}</h2><p className="text-sm text-mute">{x.summary}</p></div>
                  <Link href={`/practice?mode=compare&countryIds=${x.country_a_id},${x.country_b_id}`} className="btn">Gyakorlás</Link>
                </div>
                <div className="overflow-x-auto"><table className="table">
                  <thead><tr><th>Jellemző</th><th>{a?.name_hu}</th><th>{b?.name_hu}</th></tr></thead>
                  <tbody>{x.differences.map((d) => <tr key={d.topic}><td className="text-mute">{d.topic}</td><td>{d.a}</td><td>{d.b}</td></tr>)}</tbody>
                </table></div>
                {(x.source_url || x.license) && <p className="mt-2 break-words text-xs text-mute">Forrás: {x.source_url ? <a href={x.source_url} className="text-brand" target="_blank" rel="noopener noreferrer">{x.source_url}</a> : "–"}{x.license ? ` · ${x.license}` : ""}</p>}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
