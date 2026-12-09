import Link from "next/link";
export default function NotFound() {
  return <div className="card max-w-lg"><p className="font-medium">A gyakorlási kör nem található.</p><p className="mt-1 text-sm text-mute">Lehet, hogy egy másik fiókhoz tartozik, vagy törölve lett.</p><Link href="/practice" className="btn btn-primary mt-4">Új kör</Link></div>;
}
