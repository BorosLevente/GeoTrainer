import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";

const font = Manrope({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });
export const metadata: Metadata = {
  title: { default: "GeoTrainer", template: "%s · GeoTrainer" },
  description: "Magyar nyelvű földrajzi felismerés-tréner: ellenőrzött nyomok, okos ismétlés, részletes statisztikák."
};
export const viewport: Viewport = { themeColor: "#0b0e14", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu" className={font.variable}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-3 focus:py-2 focus:text-slate-950">Ugrás a tartalomra</a>
        {children}
      </body>
    </html>
  );
}
