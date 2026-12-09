import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./features/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0b0e14", panel: "#131822", panel2: "#1a2130", line: "#273044",
        ink: "#e6eaf2", mute: "#8b95a8", brand: "#38bdf8", accent: "#22d3ee",
        ok: "#34d399", bad: "#f87171"
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      borderRadius: { xl2: "1.1rem" }
    }
  },
  plugins: []
};
export default config;
