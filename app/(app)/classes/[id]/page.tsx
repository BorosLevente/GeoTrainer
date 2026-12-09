import Link from "next/link";
import { AssignmentForm, ClassAdminActions, SmallAction, StartAssignment } from "@/components/classes/ClassForms";
import { Badge, PageHeader, fmtDate, pct, secs } from "@/components/ui";
import { modeTitle } from "@/lib/practice/modes";
import { getCtx } from "@/lib/server/auth/session";
import { orNotFound } from "@/lib/server/page";
import { loadCategories, loadCountries } from "@/lib/server/services/catalog";
import { classDetail } from "@/lib/server/services/education";

export const metadata = { title: "Osztály" };
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const ctx = await getCtx();
  const d = await orNotFound(classDetail(ctx, params.id));
  if (d.role === "student") {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Osztály" title={d.class.name} actions={<SmallAction url={`/api/classes/${d.class.id}/leave`} label="Kilépés az osztályból" confirmText="Biztosan kilépsz? A tanár ezután nem látja az eredményeidet." danger redirectTo="/classes" />} />
        <section className="space-y-3">
          {d.assignments.length ? d.assignments.map((a) => (
            <article key={a.id} className="card flex flex-wrap items-center justify-between gap-3">
              <div><p className="font-medium">{a.title}</p><p className="text-sm text-mute">{modeTitle(a.settings.mode)} · {a.settings.count} kérdés{a.due_at ? ` · határidő: ${fmtDate(a.due_at, true)}` : ""}</p>
                <p className="mt-1 text-xs">{a.myResult.finished ? <Badge tone="ok">Kész: {a.myResult.correct}/{a.myResult.total}</Badge> : a.myResult.total ? <Badge tone="warn">Folyamatban</Badge> : <Badge>Még nem kezdted el</Badge>}</p></div>
              <StartAssignment assignmentId={a.id} />
            </article>
          )) : <p className="text-sm text-mute">Még nincs kiosztott feladat.</p>}
        </section>
      </div>
    );
  }
  const [countries, categories] = await Promise.all([loadCountries(ctx.store), loadCategories(ctx.store)]);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Osztály (tanári nézet)" title={d.class.name} description={<>Meghívókód: <span data-testid="invite-code" className="font-mono text-lg text-ink">{d.class.invite_code}</span>{d.class.is_archived && " · archivált (új diák nem csatlakozhat)"}</>}
        actions={<Link href="/classes" className="btn">← Osztályok</Link>} />
      <ClassAdminActions classId={d.class.id} archived={d.class.is_archived} />
      <AssignmentForm classId={d.class.id} countries={countries.map((c) => ({ id: c.id, name: c.name_hu }))} categories={categories.map((c) => ({ id: c.id, name: c.name_hu }))} />
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Feladatok és eredmények</h2>
        {d.assignments.length ? d.assignments.map((a) => (
          <article key={a.id} className="card">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div><p className="font-medium">{a.title}</p><p className="text-sm text-mute">{modeTitle(a.settings.mode)} · {a.settings.count} kérdés{a.due_at ? ` · határidő: ${fmtDate(a.due_at, true)}` : ""}</p>
                <p className="mt-1 text-xs text-mute">Teljesítette: {a.summary.completed}/{a.summary.students} ({pct(a.summary.completionRate)}) · átlagos pontosság: {a.summary.avgAccuracy === null ? "–" : pct(a.summary.avgAccuracy)}</p></div>
              <SmallAction url={`/api/assignments/${a.id}`} method="DELETE" label="Feladat törlése" confirmText="Biztosan törlöd a feladatot?" danger />
            </div>
            {a.results.length ? <div className="overflow-x-auto"><table className="table">
              <thead><tr><th>Diák</th><th>Állapot</th><th>Eredmény</th><th>Átl. idő</th></tr></thead>
              <tbody>{a.results.map((r) => <tr key={r.userId}><td>{r.name}</td><td>{r.finished ? <Badge tone="ok">kész</Badge> : r.total ? <Badge tone="warn">folyamatban</Badge> : <Badge>nem kezdte el</Badge>}</td><td>{r.total ? `${r.correct}/${r.total}` : "–"}</td><td>{r.total ? secs(r.avgTimeMs) : "–"}</td></tr>)}</tbody>
            </table></div> : <p className="text-sm text-mute">Még nincs diák az osztályban.</p>}
          </article>
        )) : <p className="text-sm text-mute">Még nincs feladat.</p>}
      </section>
      <section className="card">
        <h2 className="mb-3 font-semibold">Diákok ({d.members.length})</h2>
        {d.members.length ? <ul className="divide-y divide-line/60">{d.members.map((m) => (
          <li key={m.userId} className="flex items-center justify-between py-2 text-sm"><span>{m.name} <span className="text-xs text-mute">· csatlakozott {fmtDate(m.joinedAt)}</span></span>
            <SmallAction url={`/api/classes/${d.class.id}/members/${m.userId}`} method="DELETE" label="Eltávolítás" confirmText={`Eltávolítod ${m.name} diákot az osztályból?`} danger /></li>
        ))}</ul> : <p className="text-sm text-mute">Oszd meg a meghívókódot a diákokkal.</p>}
      </section>
    </div>
  );
}
