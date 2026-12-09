import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { CreateClassForm, JoinClassForm } from "@/components/classes/ClassForms";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { isTeacher } from "@/lib/permissions";
import { getCtx } from "@/lib/server/auth/session";
import { listClasses } from "@/lib/server/services/education";

export const metadata = { title: "Osztályok" };
export default async function Page() {
  const ctx = await getCtx();
  const v = ctx.viewer!;
  if (v.isGuest) return (<><PageHeader title="Osztályok" /><EmptyState icon={<GraduationCap />} title="Osztályokhoz fiók szükséges" action={<Link href="/register?next=/classes" className="btn btn-primary">Regisztráció</Link>}>Vendégként nem csatlakozhatsz osztályhoz, mert a tanár csak névvel azonosított diákok eredményét kezelheti.</EmptyState></>);
  const { teaching, joined } = await listClasses(ctx);
  const teacher = isTeacher(v);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Közösség" title="Osztályok" description="Tanárok feladatokat oszthatnak ki; a diákok meghívókóddal csatlakoznak." />
      <div className="grid gap-4 lg:grid-cols-2">
        <JoinClassForm />
        {teacher ? <CreateClassForm /> : <div className="card text-sm text-mute">Tanár vagy? A <Link href="/settings" className="text-brand">Beállításokban</Link> bekapcsolhatod a tanári funkciókat, és osztályt hozhatsz létre.</div>}
      </div>
      {teacher && (
        <section><h2 className="mb-3 text-lg font-semibold">Tanított osztályaim</h2>
          {teaching.length ? <div className="grid gap-3 md:grid-cols-2">{teaching.map((c) => (
            <Link key={c.id} href={`/classes/${c.id}`} className="card card-hover">
              <div className="flex items-start justify-between gap-2"><p className="font-medium">{c.name}</p>{c.is_archived && <Badge>archivált</Badge>}</div>
              <p className="mt-1 text-sm text-mute">{c.members} diák · kód: <span className="font-mono text-ink">{c.invite_code}</span></p>
            </Link>
          ))}</div> : <p className="text-sm text-mute">Még nincs osztályod.</p>}
        </section>
      )}
      <section><h2 className="mb-3 text-lg font-semibold">Osztályaim diákként</h2>
        {joined.length ? <div className="grid gap-3 md:grid-cols-2">{joined.map((c) => (
          <Link key={c.id} href={`/classes/${c.id}`} className="card card-hover"><p className="font-medium">{c.name}</p><p className="mt-1 text-sm text-mute">Tanár: {c.teacherName}</p></Link>
        ))}</div> : <p className="text-sm text-mute">Még nem csatlakoztál osztályhoz.</p>}
      </section>
    </div>
  );
}
