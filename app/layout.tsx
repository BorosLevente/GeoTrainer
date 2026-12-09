import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
const font = Manrope({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });
export const metadata: Metadata = { title: "GeoGuessr Trainer", description: "Magyar nyelvű GeoGuessr-tanuló alkalmazás" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="hu" className={font.variable}><body>{children}</body></html>);
}
