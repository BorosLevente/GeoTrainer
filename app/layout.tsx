import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import { Snow } from "@/components/motion/Snow";

const font = Figtree({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });
const display = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-display" });
export const metadata: Metadata = {
  title: { default: "GeoTrainer", template: "%s · GeoTrainer" },
  description: "Magyar nyelvű földrajzi felismerés-tréner: ellenőrzött nyomok, okos ismétlés, részletes statisztikák."
};
export const viewport: Viewport = { themeColor: "#f5f1e8", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu" className={`${font.variable} ${display.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-3 focus:py-2 focus:text-white">Ugrás a tartalomra</a>
        {children}
        <Snow />
      </body>
    </html>
  );
}
