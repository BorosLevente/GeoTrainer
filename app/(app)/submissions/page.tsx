import Link from "next/link";
import { Files } from "lucide-react";
import { StatusBadge } from "@/components/content/StatusBadge";
import { SubmissionActions } from "@/components/content/SubmissionActions";
import { EmptyState, PageHeader, fmtDate } from "@/components/ui";
import { getCtx } from "@/lib/server/auth/session";
import { listQuestions } from "@/lib/server/services/questions";

export const metadata = { title: "Beküldéseim" };
export default async function Page() {
  const items = await listQuestions(await getCtx(), { scope: "mine", status: "all" });
  return (
    <>
      <PageHeader eyebrow="Közösség" title="Beküldéseim" actions={<Link href="/submit" className="btn btn-primary">Új kérdés</Link>} />
      {!items.length ? <EmptyState icon={<Files />} title="Még nem küldtél be kérdést" action={<Link href="/submit" className="btn btn-primary">Első kérdés beküldése</Link>} /> : (
        <div className="space-y-3">{items.map((q) => (
          <article key={q.id} className="card flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-2"><StatusBadge status={q.status} /><span className="text-xs text-mute">v{q.version} · frissítve {fmtDate(q.updated_at, true)}</span></div>
              <p className="text-sm">{q.prompt}</p>
              {q.review_note && <p className="mt-1 text-xs text-amber-200/90">Moderátori megjegyzés: {q.review_note}</p>}
            </div>
            <SubmissionActions id={q.id} status={q.status} />
          </article>
        ))}</div>
      )}
    </>
  );
}
