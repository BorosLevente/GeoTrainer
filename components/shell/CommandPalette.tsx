"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, Globe2, Search } from "lucide-react";
import type { NavItem } from "./nav";

export interface PaletteCountry { iso2: string; name: string }
type Entry = { key: string; label: string; hint: string; href: string; icon: typeof Globe2 };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Gyorskereső (Ctrl+K / ⌘K vagy „/”): oldalak és országok, billentyűzettel kezelhető. */
export function CommandPalette({ open, onClose, items, countries }: { open: boolean; onClose: () => void; items: NavItem[]; countries: PaletteCountry[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) { setWasOpen(open); if (open) { setQ(""); setSel(0); } }
  useEffect(() => { if (open) requestAnimationFrame(() => input.current?.focus()); }, [open]);

  const entries = useMemo<Entry[]>(() => {
    const pages = items.map((i) => ({ key: i.href, label: i.label, hint: i.desc, href: i.href, icon: i.icon }));
    const lands = countries.map((c) => ({ key: `c-${c.iso2}`, label: c.name, hint: `Ország · ${c.iso2}`, href: `/countries/${c.iso2.toLowerCase()}`, icon: Globe2 }));
    const t = norm(q.trim());
    if (!t) return pages;
    const score = (e: Entry) => { const l = norm(e.label); return l.startsWith(t) ? 0 : l.includes(t) ? 1 : norm(e.hint).includes(t) ? 2 : 9; };
    return [...pages, ...lands].map((e) => [score(e), e] as const).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0]).slice(0, 12).map(([, e]) => e);
  }, [q, items, countries]);

  if (!open) return null;
  const go = (e?: Entry) => { if (!e) return; onClose(); router.push(e.href); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(entries.length - 1, s + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); go(entries[sel]); }
    else if (e.key === "Escape") onClose();
  };
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Gyorskereső">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xl animate-page-in overflow-hidden rounded-2xl border border-line bg-panel/95 shadow-2xl backdrop-blur-xl" onKeyDown={onKey}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={18} className="text-brand" aria-hidden />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} placeholder="Keress oldalt vagy országot… (pl. Norvégia, statisztika)"
            className="w-full bg-transparent py-4 text-sm outline-none placeholder:text-mute" aria-label="Keresés" role="combobox" aria-expanded aria-controls="palette-list"
            aria-activedescendant={entries[sel] ? `pal-${entries[sel].key}` : undefined} />
          <kbd className="rounded-md border border-line px-1.5 py-0.5 text-[10px] text-mute">Esc</kbd>
        </div>
        <ul id="palette-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {!q && <li className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-mute" role="presentation">Oldalak</li>}
          {entries.map((e, i) => (
            <li key={e.key} id={`pal-${e.key}`} role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)} onClick={() => go(e)}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${i === sel ? "bg-brand/10 text-ink" : "text-mute"}`}>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${i === sel ? "bg-brand/20 text-brand" : "bg-panel2"}`}><e.icon size={16} aria-hidden /></span>
              <span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{e.label}</span><span className="block truncate text-xs">{e.hint}</span></span>
              {i === sel && <CornerDownLeft size={14} className="text-brand" aria-hidden />}
            </li>
          ))}
          {!entries.length && <li className="px-3 py-8 text-center text-sm text-mute">Nincs találat erre: „{q}”.</li>}
        </ul>
        <div className="flex gap-4 border-t border-line px-4 py-2 text-[11px] text-mute"><span>↑↓ választás</span><span>Enter megnyitás</span><span>Esc bezárás</span></div>
      </div>
    </div>
  );
}
