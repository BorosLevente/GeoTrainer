/* eslint-disable @next/next/no-img-element -- statikus, már átméretezett képek */
import { ExternalLink, ImageOff, MapPin } from "lucide-react";
import type { Guide } from "@/lib/guides";
import { topicLabel, topicOf } from "@/lib/guides";

/** Mini markdown: **félkövér**, [szöveg](url). */
export function Md({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return <>{parts.map((p, i) => {
    if (p.startsWith("**")) return <strong key={i} className="font-extrabold text-ink">{p.slice(2, -2)}</strong>;
    const m = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (m) return <a key={i} href={m[2]} target="_blank" rel="noopener noreferrer" className="font-bold text-accent underline decoration-dotted underline-offset-2">{m[1]}</a>;
    return <span key={i}>{p}</span>;
  })}</>;
}

function Para({ t }: { t: string }) {
  if (t.startsWith("NOTE:")) return <p className="rounded-xl border-l-4 border-sun bg-sun/10 px-3 py-2 text-sm"><span className="mr-1 font-extrabold text-sun">Megjegyzés:</span><Md text={t.slice(5).trim()} /></p>;
  if (/^[-*] /.test(t)) return <p className="pl-4 text-sm before:-ml-3 before:mr-1.5 before:content-['•']"><Md text={t.slice(2)} /></p>;
  return <p className="text-[15px] leading-relaxed"><Md text={t} /></p>;
}

/** Plonk It-útmutató megjelenítése: lépések, tippek képpel (vagy Street View-hivatkozással), forrásmegjelöléssel. */
export function GuideView({ guide, compact = false }: { guide: Guide; compact?: boolean }) {
  const translate = `https://translate.google.com/translate?sl=en&tl=hu&u=${encodeURIComponent(guide.source)}`;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-mute">
        <span className="chip">Forrás: Plonk It · {guide.license}</span>
        <a className="chip" href={guide.source} target="_blank" rel="noopener noreferrer">Eredeti útmutató <ExternalLink size={11} className="inline" aria-hidden /></a>
        <a className="chip" href={translate} target="_blank" rel="noopener noreferrer">Magyar fordítás (Google)</a>
      </div>
      {guide.steps.map((s, si) => (
        <section key={si} aria-labelledby={`step-${guide.iso2}-${si}`}>
          <h3 id={`step-${guide.iso2}-${si}`} className={`mb-3 flex items-center gap-2 ${compact ? "text-lg" : "text-xl"}`}>
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-ink text-sm text-white">{si + 1}</span>{s.title}
          </h3>
          {s.text && <div className="space-y-2">{s.text.map((t, i) => <Para key={i} t={t} />)}</div>}
          <div className="space-y-4">
            {s.items.filter((it) => it.text.length || it.remote).map((it) => {
              const topic = topicOf(it.text.join(" "));
              const sv = it.imageLink?.includes("google.") ? it.imageLink : null;
              return (
                <article key={it.id} id={`tip-${it.id}`} className={`grid gap-4 rounded-2xl border-2 border-line bg-panel p-4 ${it.image && !compact ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]" : ""}`}>
                  {it.image && (
                    <a href={sv ?? it.image} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl bg-panel2"><img src={it.image} alt={it.text[0]?.replace(/\*\*|\[|\]\([^)]*\)/g, "").slice(0, 120) ?? ""} loading="lazy" className="h-auto w-full" /></a>
                  )}
                  <div className="min-w-0 space-y-2">
                    {topic && <span className="inline-block rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-accent">{topicLabel(topic)}</span>}
                    {it.text.map((t, i) => <Para key={i} t={t} />)}
                    {!it.image && (it.remote || sv) && (
                      <p className="flex flex-wrap items-center gap-1.5 pt-1 text-xs text-mute">
                        <ImageOff size={13} aria-hidden /> Bemutató kép:
                        {sv && <a href={sv} target="_blank" rel="noopener noreferrer" className="chip"><MapPin size={11} className="inline" aria-hidden /> Street View-ban</a>}
                        {it.remote && <a href={`${guide.source}#${si + 1}`} target="_blank" rel="noopener noreferrer" className="chip">a Plonk Iten</a>}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
