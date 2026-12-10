/**
 * Pinó – a GeoTrainer kabalája: egy vidám térképjelölő. Saját rajz (SVG), hangulattal:
 * idle (pislog, lebeg), happy (ugrál), sad (lógatja a fejét), think (oldalra néz).
 */
export type Mood = "idle" | "happy" | "sad" | "think";

export function Pino({ mood = "idle", size = 96, className = "" }: { mood?: Mood; size?: number; className?: string }) {
  const anim = mood === "happy" ? "animate-hop" : mood === "sad" ? "animate-droop" : "animate-bob";
  const body = mood === "sad" ? "#5b7a99" : "#0f8b7d";
  const dark = mood === "sad" ? "#3f5a75" : "#0b6b60";
  return (
    <svg viewBox="0 0 120 140" width={size} height={size * 140 / 120} className={`${anim} ${className}`} aria-hidden>
      <ellipse cx="60" cy="132" rx="26" ry="6" fill="#1c2b3a" opacity=".12" />
      {/* lábak */}
      <path d="M48 112 q-4 12 -12 14" stroke={dark} strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M72 112 q4 12 12 14" stroke={dark} strokeWidth="6" strokeLinecap="round" fill="none" />
      {/* test: csepp alakú jelölő */}
      <path d="M60 6 C30 6 10 28 10 56 C10 86 44 104 60 124 C76 104 110 86 110 56 C110 28 90 6 60 6 Z" fill={dark} />
      <path d="M60 2 C30 2 10 24 10 52 C10 82 44 100 60 120 C76 100 110 82 110 52 C110 24 90 2 60 2 Z" fill={body} />
      <ellipse cx="42" cy="24" rx="14" ry="8" fill="#fff" opacity=".25" transform="rotate(-25 42 24)" />
      {/* arc */}
      <circle cx="60" cy="54" r="34" fill="#fff" />
      {mood === "think" ? (
        <><circle cx="52" cy="50" r="6" fill="#1c2b3a" /><circle cx="76" cy="50" r="6" fill="#1c2b3a" /><circle cx="54" cy="48" r="2" fill="#fff" /><circle cx="78" cy="48" r="2" fill="#fff" /></>
      ) : mood === "happy" ? (
        <><path d="M40 52 q8 -10 16 0" stroke="#1c2b3a" strokeWidth="5" strokeLinecap="round" fill="none" /><path d="M64 52 q8 -10 16 0" stroke="#1c2b3a" strokeWidth="5" strokeLinecap="round" fill="none" /></>
      ) : (
        <g className={mood === "idle" ? "animate-blink" : ""} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
          <circle cx="47" cy="50" r="7" fill="#1c2b3a" /><circle cx="73" cy="50" r="7" fill="#1c2b3a" />
          <circle cx="49.5" cy="47.5" r="2.4" fill="#fff" /><circle cx="75.5" cy="47.5" r="2.4" fill="#fff" />
        </g>
      )}
      {mood === "sad" && <><path d="M38 40 l12 4" stroke="#1c2b3a" strokeWidth="3" strokeLinecap="round" /><path d="M82 40 l-12 4" stroke="#1c2b3a" strokeWidth="3" strokeLinecap="round" /></>}
      <circle cx="38" cy="64" r="5" fill="#fb7185" opacity=".45" /><circle cx="82" cy="64" r="5" fill="#fb7185" opacity=".45" />
      {mood === "sad" ? <path d="M50 74 q10 -8 20 0" stroke="#1c2b3a" strokeWidth="4" strokeLinecap="round" fill="none" />
        : mood === "think" ? <path d="M52 72 h14" stroke="#1c2b3a" strokeWidth="4" strokeLinecap="round" />
        : <path d="M48 66 q12 14 24 0 z" fill="#1c2b3a" />}
      {/* sapka télen */}
      <path d="M30 22 q30 -30 60 0 q-30 -8 -60 0z" fill="#b9472a" /><circle cx="60" cy="0" r="6" fill="#fff" />
      <rect x="28" y="18" width="64" height="9" rx="4.5" fill="#fff" />
    </svg>
  );
}

/** Szövegbuborék Pinó mellé. */
export function Bubble({ children, tone = "default", className = "" }: { children: React.ReactNode; tone?: "default" | "ok" | "bad"; className?: string }) {
  const c = tone === "ok" ? "border-ok/40 bg-[#eef8f1]" : tone === "bad" ? "border-bad/40 bg-[#fdf0ec]" : "border-line bg-panel";
  return (
    <div className={`relative animate-pop rounded-2xl border-2 ${c} px-4 py-3 text-sm shadow-glass ${className}`}>
      <span className={`absolute -left-[9px] bottom-5 h-4 w-4 rotate-45 border-b-2 border-l-2 ${c}`} aria-hidden />
      {children}
    </div>
  );
}

/** Pinó buborékkal (bal oldalt a figura). */
export function PinoSays({ mood = "idle", children, tone, size = 84 }: { mood?: Mood; children: React.ReactNode; tone?: "default" | "ok" | "bad"; size?: number }) {
  return (
    <div className="flex items-end gap-3">
      <Pino mood={mood} size={size} className="shrink-0" />
      <Bubble tone={tone} className="mb-4 min-w-0 flex-1">{children}</Bubble>
    </div>
  );
}
