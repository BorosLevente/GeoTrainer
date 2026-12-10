"use client";
import { useEffect, useState } from "react";
import { Snowflake } from "lucide-react";

const KEY = "gt_snow_off";
/** Téli hóesés (dec–feb), kikapcsolható; mozgáscsökkentésnél nem jelenik meg. */
export function Snow() {
  const [on, setOn] = useState(false);
  const [winter, setWinter] = useState(false);
  useEffect(() => {
    const m = new Date().getMonth();
    const isWinter = m === 11 || m <= 1;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    queueMicrotask(() => { setWinter(isWinter && !reduce); setOn(isWinter && !reduce && localStorage.getItem(KEY) !== "1"); });
  }, []);
  if (!winter) return null;
  const toggle = () => { const next = !on; setOn(next); try { localStorage.setItem(KEY, next ? "0" : "1"); } catch { /* privát mód */ } };
  return (
    <>
      {on && (
        <div className="pointer-events-none fixed inset-0 z-[5] overflow-hidden" aria-hidden>
          {Array.from({ length: 44 }, (_, i) => {
            const r = (n: number) => ((i * 9301 + n * 49297) % 233280) / 233280; // determinisztikus „véletlen”
            const size = 4 + r(1) * 7;
            return <span key={i} className="snowflake" style={{ left: `${r(2) * 100}%`, width: size, height: size, animationDuration: `${9 + r(3) * 12}s, ${3 + r(4) * 4}s`, animationDelay: `${-r(5) * 20}s, ${-r(6) * 5}s`, opacity: 0.55 + r(7) * 0.45 }} />;
          })}
        </div>
      )}
      <button type="button" onClick={toggle} aria-pressed={on} aria-label={on ? "Hóesés kikapcsolása" : "Hóesés bekapcsolása"} title={on ? "Hóesés kikapcsolása" : "Hóesés bekapcsolása"}
        className="fixed bottom-24 right-4 z-30 grid h-10 w-10 place-items-center rounded-full border-2 border-line bg-panel text-accent shadow-glass transition hover:scale-110 md:bottom-4">
        <Snowflake size={18} aria-hidden className={on ? "" : "opacity-40"} />
      </button>
    </>
  );
}
