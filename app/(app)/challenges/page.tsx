import Link from "next/link";
import * as Icons from "lucide-react";
import { Badge, EmptyState, PageHeader, ProgressBar, Stat, fmtDate } from "@/components/ui";
import { DAILY_XP_CAP } from "@/lib/engine/gamification";
import { getCtx } from "@/lib/server/auth/session";
import { leaderboard, loadInsights } from "@/lib/server/services/insights";

export const metadata = { title: "Kihívások" };
export default async function Page() {
  const ctx = await getCtx();
  const [ins, board] = await Promise.all([loadInsights(ctx), leaderboard(ctx)]);
  const g = ins.game;
  if (!g) return (<><PageHeader title="Kihívások" /><EmptyState icon={<Icons.Trophy />} title="A gamification ki van kapcsolva" action={<Link href="/settings" className="btn">Beállítások</Link>}>A XP, szintek és jelvények a Beállításokban kapcsolhatók be (ha az adminisztrátor engedélyezte).</EmptyState></>);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Tanulás" title="Kihívások és jelvények" description={`Az XP a helyes válaszokból jön, nehézség szerint súlyozva. Napi felső korlát: ${DAILY_XP_CAP} XP, és ugyanaz a kérdés naponta csak egyszer ér pontot – a tanulás a cél, nem a farmolás.`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card"><p className="text-xs uppercase tracking-wide text-mute">Szint {g.level.level}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{g.xp} XP</p><div className="mt-2"><ProgressBar value={g.level.progress} label="Szint-előrehaladás" /></div><p className="mt-1 text-xs text-mute">{g.level.next - g.level.current} XP a következő szintig</p></div>
        <Stat label="Mai XP" value={g.todayXp} hint={`Korlát: ${DAILY_XP_CAP}`} />
        <Stat label="Napi sorozat" value={`${g.streak.current} nap`} hint={`Leghosszabb: ${g.streak.best} nap`} />
        <div className="card"><p className="text-xs uppercase tracking-wide text-mute">Napi kihívás</p>
          {g.daily.completedToday ? <p className="mt-2 text-ok">Ma teljesítve ✓</p> : g.daily.available ? <Link href="/practice?mode=daily&autostart=1" className="btn btn-primary mt-2">Indítás</Link> : <p className="mt-2 text-sm text-mute">Nincs elég kérdés.</p>}</div>
      </div>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Jelvények</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {g.badges.map((b) => {
            const Icon = (Icons as unknown as Record<string, Icons.LucideIcon>)[b.icon] ?? Icons.Award;
            return (
              <div key={b.key} className={`card ${b.earnedAt ? "border-brand/40" : "opacity-60"}`}>
                <Icon className={b.earnedAt ? "text-brand" : "text-mute"} aria-hidden />
                <p className="mt-2 font-medium">{b.title}</p><p className="text-sm text-mute">{b.description}</p>
                <p className="mt-2 text-xs">{b.earnedAt ? <Badge tone="ok">Megszerezve · {fmtDate(b.earnedAt)}</Badge> : <Badge>Még nincs meg</Badge>}</p>
              </div>
            );
          })}
        </div>
      </section>
      <section className="card">
        <h2 className="mb-1 font-semibold">Heti ranglista</h2>
        {!board.enabled ? <p className="text-sm text-mute">A ranglistát az adminisztrátor nem kapcsolta be.</p> : (
          <>
            <p className="mb-3 text-xs text-mute">Csak azok jelennek meg, akik a Beállításokban hozzájárultak. {board.optedIn ? "Te szerepelsz rajta." : <>Te nem szerepelsz rajta – <Link href="/settings" className="text-brand">bekapcsolás</Link>.</>}</p>
            {board.rows.length ? <table className="table"><thead><tr><th>#</th><th>Név</th><th>Heti XP</th></tr></thead>
              <tbody>{board.rows.map((r) => <tr key={r.rank} className={r.isMe ? "text-brand" : ""}><td>{r.rank}</td><td>{r.name}</td><td>{r.xp}</td></tr>)}</tbody></table>
              : <p className="text-sm text-mute">Még senki nem szerzett XP-t ezen a héten.</p>}
          </>
        )}
      </section>
    </div>
  );
}
