import Link from "next/link";
import { notFound } from "next/navigation";
import { ModerationPanel } from "@/components/content/ModerationPanel";
import { StatusBadge } from "@/components/content/StatusBadge";
import { Badge, Notice, PageHeader, fmtDate } from "@/components/ui";
import { APPROVAL_CHECKLIST } from "@/lib/engine/moderation";
import { isModerator } from "@/lib/permissions";
import { getCtx } from "@/lib/server/auth/session";
import { orNotFound } from "@/lib/server/page";
import { loadCountries, loadRegions } from "@/lib/server/services/catalog";
import { getQuestionDetail } from "@/lib/server/services/questions";

export const metadata = { title: "Kérdés moderálása" };
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const ctx = await getCtx();
  if (!isModerator(ctx.viewer)) notFound();
  const [q, countries, regions, categories, history] = await Promise.all([
    orNotFound(getQuestionDetail(ctx, params.id)), loadCountries(ctx.store), loadRegions(ctx.store), ctx.store.list("categories"),
    ctx.store.list("audit_logs", { where: { entity: "question", entity_id: params.id }, order: [{ col: "created_at", asc: false }], limit: 20 })
  ]);
  const submitter = q.submitted_by ? await ctx.store.first("profiles", { id: q.submitted_by }) : null;
  const cn = (id: string) => countries.find((c) => c.id === id)?.name_hu ?? "?";
  const correct = q.type === "country" ? cn(q.countryIds[0]) : q.type === "region" ? regions.find((r) => r.id === q.region_id)?.name_hu : q.type === "multiple_choice" ? q.options.find((o) => o.is_correct)?.label : q.correct_text;
  return (
    <>
      <PageHeader eyebrow="Moderálás" title="Kérdés részletei" actions={<Link href="/moderation" className="btn">← Vissza a listához</Link>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          <section className="card space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs"><StatusBadge status={q.status} /><Badge>v{q.version}</Badge><Badge>{q.type}</Badge>
              <Badge>{categories.find((c) => c.id === q.category_id)?.name_hu ?? "?"}</Badge><Badge>{["", "Könnyű", "Közepes", "Nehéz"][q.difficulty]}</Badge>
              <Badge tone={q.certainty === "fact" ? "ok" : "warn"}>{q.certainty === "fact" ? "tény" : "jellemző jel"}</Badge></div>
            <p className="text-lg font-medium">{q.prompt}</p>
            <p className="text-sm">Helyes válasz: <strong className="text-ok">{correct ?? "?"}</strong></p>
            {q.type === "multiple_choice" && <ul className="list-disc pl-5 text-sm">{q.options.map((o) => <li key={o.id} className={o.is_correct ? "text-ok" : ""}>{o.label}{o.explanation ? <span className="text-mute"> – {o.explanation}</span> : null}</li>)}</ul>}
            {q.accepted_answers.length > 0 && <p className="text-xs text-mute">Elfogadott alakok: {q.accepted_answers.join(", ")}</p>}
            <p className="text-sm text-mute">Országok: {q.countryIds.map(cn).join(", ") || "–"}</p>
            <p className="text-sm leading-relaxed">{q.explanation}</p>
            <div className="text-xs">Források: {q.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="mr-2 break-all text-brand hover:underline">{s.title ?? s.url}</a>)}</div>
            {q.image_url && <p className="break-all text-xs text-mute">Kép: {q.image_url} · licenc: {q.media_license ?? "—"}</p>}
            {q.streetview && <p className="text-xs text-mute">Street View: {q.streetview.lat}, {q.streetview.lng}</p>}
            {q.tags.length > 0 && <div className="flex flex-wrap gap-1">{q.tags.map((t) => <Badge key={t}>#{t}</Badge>)}</div>}
            <p className="text-xs text-mute">Beküldő: {submitter?.display_name ?? "rendszer (seed)"} · felhasználási engedély: {q.license_grant ? "igen" : "nem"}</p>
          </section>
          {q.duplicates.length > 0 && (
            <Notice kind={q.duplicates.some((d) => d.level === "duplicate") ? "error" : "info"}>
              <p className="mb-1 font-medium">Hasonló kérdések</p>
              <ul className="list-disc pl-5">{q.duplicates.map((d) => <li key={d.id}><Link href={`/moderation/${d.id}`} className="hover:underline">{d.prompt}</Link> ({Math.round(d.similarity * 100)}%)</li>)}</ul>
            </Notice>
          )}
          <section className="card">
            <h2 className="mb-2 font-semibold">Előzmények</h2>
            {history.length ? <ul className="space-y-1 text-sm">{history.map((h) => <li key={h.id}><span className="text-mute">{fmtDate(h.created_at, true)}</span> · {h.action}{typeof h.details?.note === "string" && h.details.note ? ` – „${h.details.note}”` : ""}</li>)}</ul> : <p className="text-sm text-mute">Nincs naplózott moderátori művelet.</p>}
          </section>
        </div>
        <ModerationPanel id={q.id} status={q.status} ownSubmission={q.submitted_by === ctx.viewer!.id} hasStreetView={!!q.streetview} panoId={q.streetview?.pano_id ?? null} checklist={APPROVAL_CHECKLIST} />
      </div>
    </>
  );
}
