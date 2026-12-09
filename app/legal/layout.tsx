import Link from "next/link";
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/" className="text-sm text-mute hover:text-brand">← GeoTrainer</Link>
      <div className="mb-6 mt-4 rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-sm text-amber-200/90" role="note">
        TERVEZET – jogi szakértő által nem ellenőrzött szöveg. Éles indulás előtt át kell nézetni (lásd docs/KNOWN_ISSUES.md).
      </div>
      <main id="main" className="prose-geo">{children}</main>
    </div>
  );
}
