import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./features/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // „éjszakai földgömb”: mélykék alap, neon cián / zöld kiemelés, ibolya másodszín
        bg: "#060a14", panel: "#0d1424", panel2: "#141d33", line: "#22304e",
        ink: "#e8eefb", mute: "#94a2bf", brand: "#2ee6ff", accent: "#3dffa8", violet: "#a78bfa",
        ok: "#34d399", bad: "#fb7185"
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"]
      },
      borderRadius: { xl2: "1.1rem" },
      boxShadow: {
        neon: "0 0 0 1px rgba(46,230,255,.35), 0 0 24px -4px rgba(46,230,255,.45)",
        "neon-sm": "0 0 14px -4px rgba(46,230,255,.55)",
        "neon-green": "0 0 0 1px rgba(61,255,168,.35), 0 0 24px -4px rgba(61,255,168,.45)",
        glass: "inset 0 1px 0 rgba(255,255,255,.05), 0 10px 30px -12px rgba(0,0,0,.6)"
      },
      keyframes: {
        "page-in": { from: { opacity: "0", transform: "translateY(10px)" }, to: { opacity: "1", transform: "none" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "slide-in-right": { from: { transform: "translateX(100%)" }, to: { transform: "none" } },
        "sheet-up": { from: { transform: "translateY(100%)" }, to: { transform: "none" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        ping2: { "0%": { transform: "scale(1)", opacity: ".7" }, "100%": { transform: "scale(3)", opacity: "0" } },
        spin360: { to: { transform: "rotate(360deg)" } },
        meridian: { "0%": { transform: "scaleX(1)" }, "50%": { transform: "scaleX(-1)" }, "100%": { transform: "scaleX(1)" } },
        "gradient-pan": { "0%,100%": { backgroundPosition: "0% 50%" }, "50%": { backgroundPosition: "100% 50%" } }
      },
      animation: {
        "page-in": "page-in .45s cubic-bezier(.2,.7,.2,1) both",
        "fade-in": "fade-in .25s ease-out both",
        "slide-in-right": "slide-in-right .3s cubic-bezier(.2,.7,.2,1) both",
        "sheet-up": "sheet-up .35s cubic-bezier(.2,.7,.2,1) both",
        shimmer: "shimmer 1.6s infinite",
        float: "float 6s ease-in-out infinite",
        ping2: "ping2 2.4s cubic-bezier(0,0,.2,1) infinite",
        "spin-slow": "spin360 60s linear infinite",
        meridian: "meridian 9s linear infinite",
        "gradient-pan": "gradient-pan 8s ease infinite"
      }
    }
  },
  plugins: []
};
export default config;
