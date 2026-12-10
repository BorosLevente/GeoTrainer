/**
 * Díszítő, animált drótváz-földgömb (tiszta SVG + CSS animáció, JavaScript nélkül).
 * A forgást a délkörök vízszintes skálázása imitálja; a jelölők pulzálnak. Mozgáscsökkentésnél áll.
 */
const MERIDIANS = [0, 1, 2, 3, 4, 5];
const PARALLELS = [-120, -80, -40, 0, 40, 80, 120];
const PINS = [
  { x: 150, y: 150, c: "#2ee6ff", d: "0s" },
  { x: 255, y: 205, c: "#3dffa8", d: ".8s" },
  { x: 190, y: 265, c: "#a78bfa", d: "1.6s" },
  { x: 120, y: 225, c: "#3dffa8", d: "2.2s" }
];

export function Globe({ className = "" }: { className?: string }) {
  return (
    <div className={`aspect-square ${className.includes("absolute") ? "" : "relative"} ${className}`} aria-hidden>
      <div className="absolute inset-[8%] rounded-full bg-brand/20 blur-3xl" />
      <svg viewBox="0 0 400 400" className="relative h-full w-full animate-float">
        <defs>
          <radialGradient id="g-fill" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#1b3a5c" />
            <stop offset="60%" stopColor="#0b1a33" />
            <stop offset="100%" stopColor="#060a14" />
          </radialGradient>
          <linearGradient id="g-line" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#2ee6ff" />
            <stop offset="100%" stopColor="#3dffa8" />
          </linearGradient>
          <clipPath id="g-clip"><circle cx="200" cy="200" r="160" /></clipPath>
        </defs>
        <circle cx="200" cy="200" r="160" fill="url(#g-fill)" />
        <g clipPath="url(#g-clip)" fill="none" stroke="url(#g-line)" strokeWidth="1" opacity=".55">
          {PARALLELS.map((y) => {
            const r = Math.sqrt(160 * 160 - y * y);
            return <ellipse key={y} cx="200" cy={200 + y} rx={r} ry={r * 0.12} />;
          })}
          {MERIDIANS.map((i) => (
            <ellipse key={i} cx="200" cy="200" rx="160" ry="160" className="animate-meridian"
              style={{ transformBox: "fill-box", transformOrigin: "center", animationDelay: `${-i * 1.5}s` }} />
          ))}
        </g>
        <circle cx="200" cy="200" r="160" fill="none" stroke="#2ee6ff" strokeOpacity=".6" strokeWidth="1.5" />
        <g className="origin-center animate-spin-slow" style={{ transformBox: "view-box", transformOrigin: "200px 200px" }}>
          <ellipse cx="200" cy="200" rx="190" ry="60" fill="none" stroke="#a78bfa" strokeOpacity=".35" strokeDasharray="2 6" transform="rotate(-20 200 200)" />
          <circle cx="388" cy="170" r="4" fill="#a78bfa" />
        </g>
        {PINS.map((p) => (
          <g key={p.x}>
            <circle cx={p.x} cy={p.y} r="5" fill={p.c} className="animate-ping2" style={{ transformBox: "fill-box", transformOrigin: "center", animationDelay: p.d }} />
            <circle cx={p.x} cy={p.y} r="4" fill={p.c} style={{ filter: `drop-shadow(0 0 6px ${p.c})` }} />
          </g>
        ))}
      </svg>
    </div>
  );
}
