"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3, Bot, BookOpen, Dumbbell, FilePlus2, Files, Globe2, GraduationCap, LayoutDashboard, LogOut, Map, Menu, Scale, Settings,
  Shield, ShieldCheck, Star, Trophy, X
} from "lucide-react";
import { hu } from "@/lib/i18n/dictionaries";

export interface NavViewer { name: string; isGuest: boolean; isAdmin: boolean; isModerator: boolean; isTeacher: boolean; level: number | null }

type Item = { href: string; label: string; icon: typeof Globe2 };
function groups(v: NavViewer): { title: string; items: Item[] }[] {
  const n = hu.nav;
  const out = [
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

export function Sidebar({ viewer }: { viewer: NavViewer }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  // navigációkor a mobil menü bezárul (renderelés közbeni igazítás)
  const [shownPath, setShownPath] = useState(path);
  if (shownPath !== path) { setShownPath(path); setOpen(false); }
  const nav = (
    <nav className="flex flex-1 flex-col gap-5 overflow-y-auto pr-1" aria-label="Fő navigáció">
      {groups(viewer).map((g) => (
        <div key={g.title}>
          <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-mute/70">{g.title}</p>
          <div className="flex flex-col gap-0.5">
            {g.items.map((it) => {
              const on = path === it.href || path.startsWith(`${it.href}/`);
              return (
                <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${on ? "bg-brand/10 text-brand" : "text-mute hover:bg-panel2 hover:text-ink"}`}>
                  <it.icon size={17} aria-hidden />{it.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
  const footer = (
    <div className="mt-4 border-t border-line pt-3">
      <div className="flex items-center justify-between gap-2 px-2 pb-2">
        <p className="truncate text-sm">{viewer.name}{viewer.isGuest && <span className="ml-1 text-xs text-mute">({hu.common.guest})</span>}</p>
        {viewer.level !== null && <span className="shrink-0 rounded-full bg-brand/10 px-2 py-0.5 text-xs text-brand">Lv {viewer.level}</span>}
      </div>
      <form action="/auth/signout" method="post"><button className="btn w-full"><LogOut size={16} aria-hidden /> {hu.nav.signOut}</button></form>
    </div>
  );
  const brand = (
    <Link href="/dashboard" className="flex items-center gap-2 px-2 text-lg font-semibold tracking-tight">
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent text-slate-950"><Globe2 size={18} aria-hidden /></span>
      {hu.appName}
    </Link>
  );
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-panel/95 p-4 backdrop-blur md:flex">
        <div className="mb-6">{brand}</div>
        {nav}
        {footer}
      </aside>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-panel/95 px-4 py-3 backdrop-blur md:hidden">
        {brand}
        <button className="btn px-3" aria-label="Menü megnyitása" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={18} /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Navigáció">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col bg-panel p-4">
            <div className="mb-4 flex justify-end"><button className="btn px-3" aria-label="Menü bezárása" onClick={() => setOpen(false)}><X size={18} /></button></div>
            {nav}
            {footer}
          </div>
        </div>
      )}
    </>
  );
}
