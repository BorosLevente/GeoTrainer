import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./features/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // „éjszakai földgömb”: mélykék alap, neon cián / zöld kiemelés, ibolya másodszín
        bg: "#f3f8fd", panel: "#ffffff", panel2: "#eef4fa", line: "#dbe4ee",
        ink: "#1c2b3a", mute: "#5d6e82", brand: "#16a34a", "brand-dark": "#0f7a36", accent: "#0ea5e9", "accent-dark": "#0377ad", violet: "#8b5cf6",
        sun: "#f59e0b", ok: "#16a34a", bad: "#e11d48"
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"]
      },
      borderRadius: { xl2: "1.1rem" },
      boxShadow: {
        neon: "0 8px 24px -10px rgba(22,163,74,.55)",
        "neon-sm": "0 4px 14px -6px rgba(22,163,74,.5)",
        "neon-green": "0 8px 24px -10px rgba(14,165,233,.55)",
        glass: "0 2px 0 #dbe4ee, 0 12px 30px -18px rgba(28,43,58,.35)"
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
        "gradient-pan": { "0%,100%": { backgroundPosition: "0% 50%" }, "50%": { backgroundPosition: "100% 50%" } },
        bob: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        hop: { "0%,100%": { transform: "translateY(0) scale(1)" }, "30%": { transform: "translateY(-16px) scale(1.04,.96)" }, "55%": { transform: "translateY(0) scale(1.06,.94)" } },
        droop: { "0%,100%": { transform: "rotate(-4deg) translateY(2px)" }, "50%": { transform: "rotate(4deg) translateY(4px)" } },
        blink: { "0%,92%,100%": { transform: "scaleY(1)" }, "96%": { transform: "scaleY(.1)" } },
        pop: { "0%": { opacity: "0", transform: "scale(.85) translateY(6px)" }, "100%": { opacity: "1", transform: "none" } },
        wiggle: { "0%,100%": { transform: "rotate(0)" }, "25%": { transform: "rotate(-6deg)" }, "75%": { transform: "rotate(6deg)" } }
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
        "gradient-pan": "gradient-pan 8s ease infinite",
        bob: "bob 3s ease-in-out infinite", hop: "hop .9s ease-out 2", droop: "droop 2.4s ease-in-out infinite",
        blink: "blink 4s infinite", pop: "pop .35s cubic-bezier(.2,.9,.3,1.3) both", wiggle: "wiggle .5s ease-in-out"
      }
    }
  },
  plugins: []
};
export default config;
