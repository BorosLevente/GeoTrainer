"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";

/** Bejelentkezés nélkül kipróbálható mini kvíz a nyitólapon (3 ellenőrzött, közismert tény; nem menti az eredményt). */
const QUIZ = [
  { q: "Melyik ország autóin látható a „H” nemzetközi gépjárműjelzés?", options: ["Hollandia", "Magyarország", "Horvátország", "Svájc"], answer: 1,
    why: "A „H” Magyarország jelzése. Hollandiáé „NL”, Horvátországé „HR”, Svájcé „CH”." },
  { q: "Melyik ország internetes végződése a „.pt”?", options: ["Lengyelország", "Spanyolország", "Portugália", "Brazília"], answer: 2,
    why: "A .pt Portugáliáé. Lengyelország: .pl, Spanyolország: .es, Brazília: .br." },
  { q: "Melyik országban közlekednek a bal oldalon?", options: ["Írország", "Franciaország", "Belgium", "Portugália"], answer: 0,
    why: "Írország bal oldali közlekedésű, mint az Egyesült Királyság, Málta és Ciprus." }
];

export function TryQuiz({ startHref }: { startHref: string }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const done = i >= QUIZ.length;
  const item = QUIZ[i];
  const pick = (k: number) => { if (picked !== null) return; setPicked(k); if (k === item.answer) setScore((s) => s + 1); };
  const next = () => { setPicked(null); setI((x) => x + 1); };
  const reset = () => { setI(0); setPicked(null); setScore(0); };

  return (
    <div className="card glow-border relative overflow-hidden p-6">
      <div className="mb-4 flex items-center justify-between text-xs text-mute">
        <span className="eyebrow">Próbáld ki most</span>
        <span className="tabular-nums">{done ? "Kész" : `${i + 1} / ${QUIZ.length}`}</span>
      </div>
      <div className="mb-5 flex gap-1.5" aria-hidden>{QUIZ.map((_, k) => <span key={k} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${k < i || done ? "bg-accent" : k === i ? "bg-brand" : "bg-panel2"}`} />)}</div>
      {done ? (
        <div className="animate-page-in py-4 text-center" aria-live="polite">
          <p className="font-display text-5xl font-bold"><span className="neon-text">{score}</span><span className="text-mute"> / {QUIZ.length}</span></p>
          <p className="mt-2 text-sm text-mute">{score === QUIZ.length ? "Hibátlan! Nézzük a nehezebbeket." : "Nem rossz kezdés – gyakorlással gyorsan javul."}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link href={startHref} className="btn btn-primary">Igazi kör indítása <ArrowRight size={16} aria-hidden /></Link>
            <button type="button" onClick={reset} className="btn"><RotateCcw size={16} aria-hidden /> Újra</button>
          </div>
        </div>
      ) : (
        <div key={i} className="animate-page-in">
          <p className="mb-4 font-display text-lg font-semibold leading-snug">{item.q}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {item.options.map((o, k) => {
              const state = picked === null ? "" : k === item.answer ? "border-ok/60 bg-ok/10 text-ok" : k === picked ? "border-bad/60 bg-bad/10 text-bad" : "opacity-50";
              return (
                <button key={o} type="button" onClick={() => pick(k)} disabled={picked !== null}
                  className={`flex items-center justify-between rounded-xl border border-line bg-panel2/60 px-4 py-3 text-left text-sm transition hover:border-brand/60 disabled:cursor-default ${state}`}>
                  {o}{picked !== null && k === item.answer ? <Check size={16} aria-hidden /> : picked === k ? <X size={16} aria-hidden /> : null}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="mt-4 flex animate-page-in flex-wrap items-end justify-between gap-3" aria-live="polite">
              <p className="max-w-md text-sm text-mute"><span className={picked === item.answer ? "font-semibold text-ok" : "font-semibold text-bad"}>{picked === item.answer ? "Helyes! " : "Nem talált. "}</span>{item.why}</p>
              <button type="button" onClick={next} className="btn btn-primary">{i + 1 < QUIZ.length ? "Következő" : "Eredmény"} <ArrowRight size={16} aria-hidden /></button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
