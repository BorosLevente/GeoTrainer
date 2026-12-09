"use client";
import Link from "next/link";
import { Notice } from "@/components/Notice";
/** Váratlan szerverhiba esetén sem jelenítünk meg belső hibaüzenetet vagy stack trace-t. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="space-y-3 max-w-xl">
      <Notice kind="error">Váratlan hiba történt az oldal betöltésekor. Próbáld újra, vagy lépj vissza a főoldalra.</Notice>
      <div className="flex gap-2"><button className="btn btn-primary" onClick={reset}>Újrapróbálás</button><Link className="btn" href="/dashboard">Dashboard</Link></div>
    </div>
  );
}
