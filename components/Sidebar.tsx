"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3, Bot, BookOpen, ChevronDown, ChevronRight, Dumbbell, FilePlus2, Files, Globe2, GraduationCap, LayoutDashboard, LogOut, Map, Menu, Scale,
  Settings, Shield, ShieldCheck, Sparkles, Star, Trophy, X
} from "lucide-react";
import { ScrollHeader } from "@/components/motion/ScrollHeader";
import { hu } from "@/lib/i18n/dictionaries";

export interface NavViewer { name: string; isGuest: boolean; isAdmin: boolean; isModerator: boolean; isTeacher: boolean; level: number | null }

type Item = { href: string; label: string; icon: typeof Globe2 };
type Group = { title: string; items: Item[] };
function groups(v: NavViewer): Group[] {
  const n = hu.nav;
  const out: Group[] = [
    { title: n.groupLearn, items: [
      { href: "/dashboard", label: n.dashboard, icon: LayoutDashboard }, { href: "/practice", label: n.practice, icon: Dumbbell },
      { href: "/stats", label: n.stats, icon: BarChart3 }, { href: "/challenges", label: n.challenges, icon: Trophy }
    ] },
    { title: n.groupExplore, items: [
      { href: "/map", label: n.map, icon: Map }, { href: "/countries", label: n.countries, icon: Globe2 }, { href: "/compare", label: n.compare, icon: Scale },
      { href: "/lessons", label: n.lessons, icon: BookOpen }, { href: "/favorites", label: n.favorites, icon: Star }, { href: "/assistant", label: n.assistant, icon: Bot }
    ] },
    { title: n.groupCommunity, items: [
      { href: "/classes", label: n.classes, icon: GraduationCap },
      ...(!v.isGuest ? [{ href: "/submit", label: n.submit, icon: FilePlus2 }, { href: "/submissions", label: n.submissions, icon: Files }] : [])
    ] }
  ];
  const manage: Item[] = [];
  if (v.isModerator) manage.push({ href: "/moderation", label: n.moderation, icon: ShieldCheck });
  if (v.isAdmin) manage.push({ href: "/admin", label: n.admin, icon: Shield });
  manage.push({ href: "/settings", label: n.settings, icon: Settings });
  out.push({ title: n.groupManage, items: manage });
  return out;
}

const isOn = (path: string, href: string) => path === href || path.startsWith(`${href}/`);
const STORAGE_KEY = "gt_nav_closed";

export function Sidebar({ viewer }: { viewer: NavViewer }) {
  const path = usePathname();
  const all = groups(viewer);
  const [open, setOpen] = useState(false);
  // összecsukott menücsoportok (a választás megmarad a böngészőben)
  const [closed, setClosed] = useState<string[]>([]);
  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"); if (Array.isArray(saved)) queueMicrotask(() => setClosed(saved)); } catch { /* üres */ }
  }, []);
  const toggle = (title: string) => setClosed((c) => {
    const next = c.includes(title) ? c.filter((t) => t !== title) : [...c, title];
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* privát mód */ }
    return next;
  });
  // navigációkor a mobil menü bezárul (renderelés közbeni igazítás)
  const [shownPath, setShownPath] = useState(path);
  if (shownPath !== path) { setShownPath(path); setOpen(false); }
  // Esc bezárja a mobil menüt
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const current = all.flatMap((g) => g.items.map((it) => ({ group: g.title, ...it }))).find((it) => isOn(path, it.href));

  const nav = (
    <nav className="flex flex-1 flex-col gap-3 overflow-y-auto pr-1" aria-label="Fő navigáció">
      {all.map((g) => {
        const hasActive = g.items.some((it) => isOn(path, it.href));
        const expanded = hasActive || !closed.includes(g.title);
        const id = `nav-${g.title}`;
        return (
          <div key={g.title}>
            <button type="button" onClick={() => toggle(g.title)} aria-expanded={expanded} aria-controls={id} disabled={hasActive}
              className="group mb-1 flex w-full items-center justify-between rounded-lg px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-mute/70 transition-colors hover:text-ink disabled:cursor-default disabled:hover:text-mute/70">
              {g.title}
              <ChevronDown size={14} aria-hidden className={`transition-transform duration-300 ${expanded ? "" : "-rotate-90"} ${hasActive ? "opacity-0" : ""}`} />
            </button>
            <div id={id} className="collapse-grid" data-open={expanded}>
              <div className="flex flex-col gap-0.5">
                {g.items.map((it) => {
                  const on = isOn(path, it.href);
                  return (
                    <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined} tabIndex={expanded ? undefined : -1}
                      className={`relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all duration-200 ${on ? "bg-gradient-to-r from-brand/15 to-transparent text-brand" : "text-mute hover:translate-x-0.5 hover:bg-panel2/70 hover:text-ink"}`}>
                      {on && <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-brand shadow-[0_0_12px_2px_rgba(46,230,255,.7)]" aria-hidden />}
                      <it.icon size={17} aria-hidden className={on ? "drop-shadow-[0_0_6px_rgba(46,230,255,.8)]" : ""} />{it.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
  const initials = viewer.name.trim().split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "?";
  const footer = (
    <div className="mt-4 border-t border-line/70 pt-3">
      <div className="flex items-center gap-3 px-2 pb-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand/30 to-accent/30 text-xs font-bold text-ink ring-1 ring-brand/40" aria-hidden>{initials}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{viewer.name}</p>
          <p className="text-xs text-mute">{viewer.isGuest ? hu.common.guest : viewer.isAdmin ? "Admin" : viewer.isModerator ? "Moderátor" : viewer.isTeacher ? "Tanár" : "Tanuló"}</p>
        </div>
        {viewer.level !== null && <span className="shrink-0 rounded-full bg-brand/10 px-2 py-0.5 text-xs text-brand">Lv {viewer.level}</span>}
      </div>
      <form action="/auth/signout" method="post"><button className="btn w-full"><LogOut size={16} aria-hidden /> {hu.nav.signOut}</button></form>
    </div>
  );
  const brand = (
    <Link href="/dashboard" className="group flex items-center gap-2.5 px-2 font-display text-lg font-bold tracking-tight">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent text-slate-950 shadow-neon transition-transform duration-300 group-hover:rotate-12">
        <Globe2 size={19} aria-hidden />
      </span>
      <span>Geo<span className="text-brand">Trainer</span></span>
    </Link>
  );
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line/70 bg-panel/70 p-4 backdrop-blur-xl md:flex">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-brand/10 to-transparent" aria-hidden />
        <div className="relative mb-6">{brand}</div>
        {nav}
        {footer}
      </aside>

      <ScrollHeader className="md:ml-0">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="md:hidden">{brand}</div>
          <p className="hidden items-center gap-1.5 text-sm text-mute md:flex" aria-label="Hol vagy">
            {current ? <>{current.group}<ChevronRight size={14} aria-hidden /><span className="font-medium text-ink">{current.label}</span></> : hu.appName}
          </p>
          <div className="flex items-center gap-2">
            {viewer.isGuest && <Link href="/register" className="btn hidden sm:inline-flex">Fiók létrehozása</Link>}
            {!path.startsWith("/practice") && <Link href="/practice" className="btn btn-primary hidden sm:inline-flex"><Sparkles size={16} aria-hidden /> Új gyakorlás</Link>}
            <button className="btn px-3 md:hidden" aria-label="Menü megnyitása" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={18} /></button>
          </div>
        </div>
      </ScrollHeader>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Navigáció">
          <div className="absolute inset-0 animate-fade-in bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] animate-slide-in-right flex-col border-l border-line bg-panel/95 p-4 backdrop-blur-xl">
            <div className="mb-4 flex items-center justify-between">{brand}<button className="btn px-3" aria-label="Menü bezárása" onClick={() => setOpen(false)}><X size={18} /></button></div>
            {nav}
            {footer}
          </div>
        </div>
      )}
    </>
  );
}
