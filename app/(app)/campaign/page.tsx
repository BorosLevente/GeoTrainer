import Link from "next/link";
import { Check, Crown, Lock, Star, Trophy } from "lucide-react";
import { Pino, Bubble } from "@/components/mascot/Pino";
import { PASS_STEP, PASS_TEST } from "@/lib/campaign";
import { getCtx } from "@/lib/server/auth/session";
import { loadCampaign } from "@/lib/server/services/campaign";

export const metadata = { title: "Kampány" };

const flag = (iso2: string) => iso2.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
/** Kígyózó ösvény: vízszintes eltolás indexenként. */
const offset = (i: number) => Math.round(Math.sin(i * 0.9) * 70);

export default async function Page() {
  const ctx = await getCtx();
  const { path, idOf, nameOf } = await loadCampaign(ctx);
  const total = path.reduce((n, u) => n + u.nodes.length + 1, 0);
  const done = path.reduce((n, u) => n + u.nodes.filter((x) => x.state === "done").length + (u.test.state === "done" ? 1 : 0), 0);
  const href = (isos: string[], count: number) => `/practice?mode=clue&countryIds=${isos.map((c) => idOf[c]).join(",")}&count=${count}&autostart=1`;

  return (
    <div className="mx-auto max-w-2xl pb-10">
      <div className="card mb-6 flex items-center gap-4">
        <Pino mood={done ? "happy" : "idle"} size={70} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl">Világkörüli kampány</h1>
          <p className="text-sm text-mute">Lépkedj országról országra! Egy lépés teljesítve: legalább {Math.round(PASS_STEP * 100)}%, az egység végi teszt: {Math.round(PASS_TEST * 100)}%.</p>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-panel2"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(done / Math.max(1, total)) * 100}%` }} /></div>
          <p className="mt-1 text-xs font-bold text-mute">{done} / {total} állomás</p>
        </div>
      </div>

      {path.filter((u) => u.countries.length).map((u, ui) => (
        <section key={u.key} className="mb-10" aria-labelledby={`unit-${u.key}`}>
          <div className="mb-6 rounded-2xl border-b-4 px-5 py-4 text-white" style={{ background: u.color, borderColor: "rgba(0,0,0,.2)" }}>
            <p className="text-xs font-extrabold uppercase tracking-widest opacity-80">{ui + 1}. egység</p>
            <h2 id={`unit-${u.key}`} className="text-xl">{u.title}</h2>
            <p className="text-sm opacity-90">{u.subtitle}</p>
          </div>
          <ol className="flex flex-col items-center gap-5">
            {u.nodes.map((n, i) => {
              const locked = n.state === "locked";
              const body = (
                <span className={`relative grid h-[72px] w-[72px] place-items-center rounded-full border-b-[6px] text-3xl transition ${locked ? "border-[#c9d4df] bg-[#e3ebf2] grayscale" : n.state === "done" ? "border-black/20 text-white hover:brightness-110" : "border-black/20 text-white hover:-translate-y-0.5"}`}
                  style={locked ? undefined : { background: n.state === "done" ? "#f59e0b" : u.color }}>
                  <span aria-hidden>{flag(n.iso2)}</span>
                  {n.state === "done" && <Check size={18} className="absolute -right-1 -top-1 rounded-full bg-ok p-0.5 text-white" aria-hidden />}
                  {locked && <Lock size={16} className="absolute -right-1 -top-1 rounded-full bg-mute p-0.5 text-white" aria-hidden />}
                  {n.state === "current" && <span className="absolute inset-[-8px] animate-ping2 rounded-full border-4" style={{ borderColor: u.color }} aria-hidden />}
                </span>
              );
              return (
                <li key={n.iso2} className="relative flex flex-col items-center" style={{ transform: `translateX(${offset(i)}px)` }}>
                  {n.state === "current" && (
                    <div className="absolute bottom-1 right-[92px] hidden w-56 items-end gap-1 sm:flex">
                      <Bubble className="text-xs">Következő állomás: <strong>{nameOf[n.iso2]}</strong>! Indulunk?</Bubble>
                      <Pino size={54} />
                    </div>
                  )}
                  {locked ? <span aria-label={`${nameOf[n.iso2]} – zárolva`}>{body}</span>
                    : <Link href={href([n.iso2], 8)} aria-label={`${nameOf[n.iso2]} gyakorlása`}>{body}</Link>}
                  <span className={`mt-1 text-xs font-extrabold ${locked ? "text-mute" : ""}`}>{nameOf[n.iso2]}</span>
                  {n.best !== null && <span className="flex items-center gap-0.5 text-[11px] text-mute"><Star size={11} className="fill-sun text-sun" aria-hidden />{Math.round(n.best * 100)}%</span>}
                </li>
              );
            })}
            <li className="mt-2 flex flex-col items-center">
              {u.test.state === "locked"
                ? <span className="grid h-20 w-20 place-items-center rounded-2xl border-b-[6px] border-[#c9d4df] bg-[#e3ebf2] text-mute" aria-label={`${u.title} teszt – zárolva`}><Trophy size={34} aria-hidden /></span>
                : <Link href={href(u.countries, Math.min(15, u.countries.length * 3))} aria-label={`${u.title} záróteszt`}
                    className={`grid h-20 w-20 place-items-center rounded-2xl border-b-[6px] border-black/20 text-white transition hover:-translate-y-0.5 ${u.test.state === "current" ? "animate-wiggle" : ""}`}
                    style={{ background: u.test.state === "done" ? "#f59e0b" : u.color }}>
                    {u.test.state === "done" ? <Crown size={34} aria-hidden /> : <Trophy size={34} aria-hidden />}
                  </Link>}
              <span className="mt-1 text-xs font-extrabold">Egységteszt{u.test.best !== null ? ` · ${Math.round(u.test.best * 100)}%` : ""}</span>
            </li>
          </ol>
        </section>
      ))}
    </div>
  );
}
