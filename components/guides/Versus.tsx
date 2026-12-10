"use client";
import { useEffect, useState } from "react";
import type { Guide } from "@/lib/guides";
import { TOPICS, topicOf } from "@/lib/guides";
import { Md } from "./GuideView";

interface Opt { iso2: string; name: string }

/** Két ország útmutatója témánként egymás mellett (pl. magyar vs. horvát bollard). */
export function Versus({ countries }: { countries: Opt[] }) {
  const [a, setA] = useState("HU"); const [b, setB] = useState("HR");
  const [ga, setGa] = useState<Guide | null>(null); const [gb, setGb] = useState<Guide | null>(null);
  useEffect(() => { fetch(`/api/guides/${a}`).then((r) => r.json()).then(setGa); }, [a]);
  useEffect(() => { fetch(`/api/guides/${b}`).then((r) => r.json()).then(setGb); }, [b]);
  const byTopic = (g: Guide | null) => {
    const m = new Map<string, string[]>();
    for (const it of g?.steps.flatMap((s) => s.items) ?? []) { const t = topicOf(it.text.join(" ")); if (t && !m.has(t)) m.set(t, it.text); }
    return m;
  };
  const ma = byTopic(ga), mb = byTopic(gb);
  const name = (iso: string) => countries.find((c) => c.iso2 === iso)?.name ?? iso;
  const sel = (v: string, set: (s: string) => void, label: string) => (
    <select aria-label={label} className="input" value={v} onChange={(e) => set(e.target.value)}>{countries.map((c) => <option key={c.iso2} value={c.iso2}>{c.name}</option>)}</select>
  );
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">{sel(a, setA, "Első ország")}<span className="font-display text-xl font-extrabold text-accent">vs</span>{sel(b, setB, "Második ország")}</div>
      {TOPICS.filter(([k]) => ma.has(k) || mb.has(k)).map(([k, label]) => (
        <section key={k} className="card">
          <h2 className="mb-3 text-lg">{label}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {[[a, ma], [b, mb]].map(([iso, m]) => (
              <div key={iso as string} className="space-y-1.5 rounded-xl bg-panel2/60 p-3 text-sm leading-relaxed">
                <p className="text-xs font-extrabold uppercase tracking-wide text-brand">{name(iso as string)}</p>
                {((m as Map<string, string[]>).get(k) ?? ["Nincs külön tipp ebben a témában."]).map((t, i) => <p key={i}><Md text={t} /></p>)}
              </div>
            ))}
          </div>
        </section>
      ))}
      <p className="text-xs text-mute">Forrás: Plonk It (CC BY-NC-SA 4.0)</p>
    </div>
  );
}
