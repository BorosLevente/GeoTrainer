"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, RotateCcw, Shuffle } from "lucide-react";
import type { Guide } from "@/lib/guides";
import { topicLabel, topicOf } from "@/lib/guides";
import { Md } from "./GuideView";
import { Pino } from "@/components/mascot/Pino";

interface Opt { iso2: string; name: string }
const KEY = "gt_cards_known";

/** Tanulókártyák az útmutató tippjeiből: elöl a téma és az ország, hátul a tipp. A „Tudom” kártyák kimaradnak (helyben tárolva). */
export function Flashcards({ countries }: { countries: Opt[] }) {
  const [iso2, setIso2] = useState(countries.find((c) => c.iso2 === "HU")?.iso2 ?? countries[0]?.iso2);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [known, setKnown] = useState<string[]>([]);
  useEffect(() => { queueMicrotask(() => { try { setKnown(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { /* */ } }); }, []);
  useEffect(() => {
    let alive = true;
    fetch(`/api/guides/${iso2}`).then((r) => r.json()).then((g) => { if (alive) { setGuide(g); setI(0); setFlip(false); } });
    return () => { alive = false; };
  }, [iso2]);
  const cards = useMemo(() => (guide?.steps ?? []).flatMap((s) => s.items).filter((it) => it.text.length && !known.includes(`${iso2}:${it.id}`)), [guide, known, iso2]);
  const card = cards[i % Math.max(1, cards.length)];
  const name = countries.find((c) => c.iso2 === iso2)?.name ?? iso2;
  const mark = () => { const k = [...known, `${iso2}:${card.id}`]; setKnown(k); localStorage.setItem(KEY, JSON.stringify(k)); setFlip(false); };
  const next = () => { setI((x) => x + 1); setFlip(false); };
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="label m-0" htmlFor="fc-c">Ország</label>
        <select id="fc-c" className="input max-w-xs" value={iso2} onChange={(e) => setIso2(e.target.value)}>{countries.map((c) => <option key={c.iso2} value={c.iso2}>{c.name}</option>)}</select>
        <span className="ml-auto text-sm text-mute">{cards.length} kártya hátra</span>
      </div>
      {!guide ? <div className="skeleton h-72" /> : !card ? (
        <div className="card flex flex-col items-center gap-3 py-10 text-center"><Pino mood="happy" size={90} /><p className="text-lg font-bold">Minden kártyát tudsz ebből az országból!</p>
          <button className="btn" onClick={() => { const k = known.filter((x) => !x.startsWith(`${iso2}:`)); setKnown(k); localStorage.setItem(KEY, JSON.stringify(k)); }}><RotateCcw size={16} aria-hidden /> Újrakezdés</button></div>
      ) : (
        <>
          <button type="button" onClick={() => setFlip((f) => !f)} aria-label={flip ? "Kártya eleje" : "Kártya megfordítása"} className="block w-full [perspective:1200px]">
            <div className={`relative min-h-72 w-full transition-transform duration-500 [transform-style:preserve-3d] ${flip ? "[transform:rotateY(180deg)]" : ""}`}>
              <div className="card absolute inset-0 flex flex-col items-center justify-center gap-3 text-center [backface-visibility:hidden]">
                <p className="eyebrow">{name}</p>
                <p className="font-display text-3xl font-extrabold">{topicLabel(topicOf(card.text.join(" ")) ?? "") || "Jellegzetesség"}</p>
                <p className="text-sm text-mute">Mit tudsz erről? Gondold végig, majd kattints a megfordításhoz.</p>
              </div>
              <div className="card absolute inset-0 overflow-y-auto text-left [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <div className="space-y-2 text-[15px] leading-relaxed">{card.text.map((t, k) => <p key={k}><Md text={t} /></p>)}</div>
              </div>
            </div>
          </button>
          <div className="flex justify-center gap-2">
            <button className="btn" onClick={next}><Shuffle size={16} aria-hidden /> Még gyakorlom</button>
            <button className="btn btn-primary" onClick={mark} disabled={!flip}><Check size={16} aria-hidden /> Tudom</button>
          </div>
          <p className="text-center text-xs text-mute">Forrás: Plonk It ({guide.license})</p>
        </>
      )}
    </div>
  );
}
