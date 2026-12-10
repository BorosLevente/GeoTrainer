import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
export { Notice } from "@/components/Notice";

/** Oldalfejléc: cím, opcionális leírás és műveletek. */
export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; eyebrow?: string }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight md:text-4xl">{title}</h1>
        <div className="mt-3 h-[3px] w-16 rounded-full bg-gradient-to-r from-brand to-accent shadow-neon-sm" aria-hidden />
        {description && <p className="mt-1 max-w-2xl text-sm text-mute">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 py-10 text-center">
      {icon && <div className="mb-1 text-mute">{icon}</div>}
      <p className="font-medium">{title}</p>
      {children && <div className="max-w-md text-sm text-mute">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "ok" | "bad" | "brand" }) {
  const color = tone === "ok" ? "text-ok" : tone === "bad" ? "text-bad" : tone === "brand" ? "text-brand" : "text-ink";
  return (
    <div className="card card-hover overflow-hidden">
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-brand/10 blur-2xl" aria-hidden />
      <p className="text-xs uppercase tracking-wide text-mute">{label}</p>
      <p className={`mt-1 font-display text-3xl font-bold tabular-nums ${color}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-mute">{hint}</p>}
    </div>
  );
}

/** Lenyíló blokk (natív details/summary: billentyűzettel, képernyőolvasóval is működik; animált nyitás). */
export function Disclosure({ title, children, defaultOpen, icon }: { title: ReactNode; children: ReactNode; defaultOpen?: boolean; icon?: ReactNode }) {
  return (
    <details className="disclosure" open={defaultOpen}>
      <summary><span className="flex items-center gap-3">{icon}{title}</span><ChevronDown size={18} className="chev" aria-hidden /></summary>
      <div className="px-5 pb-5 text-sm text-mute">{children}</div>
    </details>
  );
}

export function Badge({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "ok" | "bad" | "brand" | "warn" }) {
  const cls = { default: "border-line text-mute", ok: "border-ok/40 text-ok", bad: "border-bad/40 text-bad", brand: "border-brand/40 text-brand", warn: "border-amber-400/40 text-amber-700" }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${cls}`}>{children}</span>;
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label} className="h-2 w-full overflow-hidden rounded-full bg-panel2">
      <div className="h-full rounded-full bg-gradient-to-r from-brand to-accent shadow-neon-sm transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Zászló-emoji az ISO-kódból (nem kép, így nincs licencproblémája; Windows alatt betűkódként jelenik meg). */
export function flagEmoji(iso2: string | null | undefined): string {
  if (!iso2 || !/^[A-Z]{2}$/i.test(iso2)) return "🏳️";
  return String.fromCodePoint(...[...iso2.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
export function CountryLabel({ iso2, name, href }: { iso2: string; name: string; href?: string }) {
  const inner = <><span className="rounded bg-panel2 px-1 font-mono text-[10px] text-mute">{iso2}</span><span>{name}</span></>;
  return href ? <Link href={href} className="inline-flex items-center gap-1.5 hover:text-brand">{inner}</Link> : <span className="inline-flex items-center gap-1.5">{inner}</span>;
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const secs = (ms: number) => `${(ms / 1000).toFixed(1)} mp`;
export function fmtDate(iso: string | null | undefined, withTime = false) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("hu-HU", { timeZone: "Europe/Budapest", year: "numeric", month: "2-digit", day: "2-digit", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) }).format(new Date(iso));
}
