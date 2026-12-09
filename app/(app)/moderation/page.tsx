import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { ReportActions } from "@/components/content/ReportActions";
import { StatusBadge } from "@/components/content/StatusBadge";
import { Badge, EmptyState, PageHeader, fmtDate } from "@/components/ui";
import { isModerator } from "@/lib/permissions";
import { getCtx } from "@/lib/server/auth/session";
import { listQuestions, listReports } from "@/lib/server/services/questions";
import type { QuestionStatus } from "@/types/domain";

export const metadata = { title: "Moderálás" };
const TABS = [
  { k: "pending_review", label: "Várakozó" }, { k: "approved", label: "Jóváhagyott" }, { k: "rejected", label: "Elutasított" }, { k: "draft", label: "Vázlat" },
  { k: "archived", label: "Archivált" }, { k: "reports", label: "Jelentések" }
];
const REASON: Record<string, string> = { incorrect: "Hibás", ambiguous: "Nem egyértelmű", license: "Licenc", duplicate: "Duplikátum", abuse: "Visszaélés", other: "Egyéb" };

export default async function Page(props: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const searchParams = await props.searchParams;
  const ctx = await getCtx();
  if (!isModerator(ctx.viewer)) notFound();
  const tab = TABS.some((t) => t.k === searchParams.tab) ? searchParams.tab! : "pending_review";
  const reports = await listReports(ctx, "open");
  const questions = tab === "reports" ? [] : await listQuestions(ctx, { scope: "moderation", status: tab as QuestionStatus, q: searchParams.q?.slice(0, 100) });
  return (
    <>
      <PageHeader eyebrow="Kezelés" title="Moderálás" description="Minden kérdés csak jóváhagyás után kerül a gyakorlásba. Saját beküldést nem hagyhatsz jóvá; minden döntés naplózódik." />
      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Moderálási nézetek">
        {TABS.map((t) => <Link key={t.k} href={`/moderation?tab=${t.k}`} className={`chip ${tab === t.k ? "chip-on" : ""}`} aria-current={tab === t.k ? "page" : undefined}>{t.label}{t.k === "reports" && reports.length ? ` (${reports.length})` : ""}</Link>)}
      </nav>
      {tab !== "reports" && (
        <form className="mb-4 flex gap-2" role="search"><input type="hidden" name="tab" value={tab} /><input name="q" defaultValue={searchParams.q} className="input max-w-sm" placeholder="Keresés a kérdésszövegben" aria-label="Keresés" /><button className="btn">Keresés</button></form>
      )}
      {tab === "reports" ? (
        reports.length ? <div className="space-y-3">{reports.map((r) => (
          <article key={r.id} className="card flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-2"><Badge tone="warn">{REASON[r.reason] ?? r.reason}</Badge>{r.questionStatus && <StatusBadge status={r.questionStatus} />}<span className="text-xs text-mute">{fmtDate(r.created_at, true)} · {r.reporterName ?? "törölt felhasználó"}</span></div>
              <Link href={`/moderation/${r.question_id}`} className="text-sm hover:text-brand">{r.questionPrompt}</Link>
              {r.details && <p className="mt-1 text-sm text-mute">„{r.details}”</p>}
            </div>
            <ReportActions id={r.id} />
          </article>
        ))}</div> : <EmptyState icon={<ShieldCheck />} title="Nincs nyitott jelentés" />
      ) : questions.length ? (
        <div className="card overflow-x-auto p-0"><table className="table">
          <thead><tr><th>Kérdés</th><th>Típus</th><th>Beküldő</th><th>Frissítve</th><th /></tr></thead>
          <tbody>{questions.map((q) => (
            <tr key={q.id}><td className="max-w-md"><Link href={`/moderation/${q.id}`} className="hover:text-brand">{q.prompt}</Link>{q.openReports > 0 && <> <Badge tone="warn">{q.openReports} jelentés</Badge></>}</td>
              <td className="text-mute">{q.type}</td><td className="text-mute">{q.submitterName ?? "rendszer (seed)"}</td><td className="text-mute">{fmtDate(q.updated_at)}</td>
              <td><Link href={`/moderation/${q.id}`} className="text-brand hover:underline">Megnyitás</Link></td></tr>
          ))}</tbody>
        </table></div>
      ) : <EmptyState icon={<ShieldCheck />} title="Nincs kérdés ebben a nézetben" />}
    </>
  );
}
