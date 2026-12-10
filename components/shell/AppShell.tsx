"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Compass, Dumbbell, LayoutDashboard, LogOut, Map, Menu, Search, Sparkles, UserPlus, X, BookOpen } from "lucide-react";
import { ScrollHeader } from "@/components/motion/ScrollHeader";
import { hu } from "@/lib/i18n/dictionaries";
import { CommandPalette, type PaletteCountry } from "./CommandPalette";
import { PRIMARY, accountItems, isActive, navGroups, roleLabel, type NavGroup, type NavViewer } from "./nav";

/**
 * Az alkalmazás kerete: asztalon felső menüsor lenyíló menükkel, gyorskeresővel és profilmenüvel;
 * mobilon alsó fülsáv (mint egy mobilalkalmazásban) és teljes menü alulról felcsúszó lapon.
 */
export function AppShell({ viewer, countries, children }: { viewer: NavViewer; countries: PaletteCountry[]; children: ReactNode }) {
  const path = usePathname();
  const groups = navGroups(viewer);
  const account = accountItems(viewer);
  const [menu, setMenu] = useState<string | null>(null); // nyitott lenyíló: csoport-kulcs | "account" | "sheet"
  const [palette, setPalette] = useState(false);
  const bar = useRef<HTMLDivElement>(null);

  // navigációkor minden lenyíló bezárul
  const [shownPath, setShownPath] = useState(path);
  if (shownPath !== path) { setShownPath(path); setMenu(null); }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? "");
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) { e.preventDefault(); setMenu(null); setPalette(true); }
      else if (e.key === "Escape") setMenu(null);
    };
    const onClick = (e: MouseEvent) => { if (bar.current && !bar.current.contains(e.target as Node)) setMenu((m) => (m === "sheet" ? m : null)); };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, []);

  const initials = viewer.name.trim().split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "?";
  const toggle = (k: string) => setMenu((m) => (m === k ? null : k));
  const allItems = [...groups.flatMap((g) => g.items), ...account];

  const brand = (
    <Link href="/dashboard" className="group flex shrink-0 items-center gap-2.5 font-display text-lg font-bold tracking-tight">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent text-white shadow-neon transition-transform duration-300 group-hover:rotate-12"><Compass size={19} aria-hidden /></span>
      <span className="hidden sm:inline">Geo<span className="text-brand">Trainer</span></span>
    </Link>
  );

  const dropdown = (g: NavGroup) => {
    const open = menu === g.key;
    const active = g.items.some((it) => isActive(path, it.href));
    return (
      <div key={g.key} className="relative">
        <button type="button" onClick={() => toggle(g.key)} aria-expanded={open} aria-haspopup="true"
          className={`flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${active ? "text-brand" : "text-mute hover:text-ink"} ${open ? "bg-panel2 text-ink" : ""}`}>
          {g.title}<ChevronDown size={15} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
        {open && (
          <div className="absolute left-0 top-full z-50 mt-2 w-[30rem] animate-page-in rounded-2xl border border-line bg-panel p-2 shadow-2xl">
            <div className="grid grid-cols-2 gap-1">
              {g.items.map((it) => {
                const on = isActive(path, it.href);
                return (
                  <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined}
                    className={`group flex items-start gap-3 rounded-xl p-3 transition-colors ${on ? "bg-brand/10" : "hover:bg-panel2"}`}>
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ring-1 transition ${on ? "bg-brand/20 text-brand ring-brand/40" : "bg-panel2 text-mute ring-line group-hover:text-brand group-hover:ring-brand/40"}`}><it.icon size={17} aria-hidden /></span>
                    <span><span className={`block text-sm font-medium ${on ? "text-brand" : "text-ink"}`}>{it.label}</span><span className="block text-xs text-mute">{it.desc}</span></span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const searchButton = (
    <button type="button" onClick={() => setPalette(true)} aria-label="Keresés (Ctrl+K)"
      className="flex items-center gap-2 rounded-xl border border-line bg-panel2/60 px-3 py-2 text-sm text-mute transition hover:border-brand/50 hover:text-ink">
      <Search size={16} aria-hidden /><span className="hidden whitespace-nowrap lg:inline">Keresés…</span>
      <kbd className="hidden whitespace-nowrap rounded-md border border-line px-1.5 text-[10px] xl:inline">Ctrl K</kbd>
    </button>
  );

  const accountMenu = (
    <div className="relative">
      <button type="button" onClick={() => toggle("account")} aria-expanded={menu === "account"} aria-haspopup="true" aria-label="Profilmenü"
        className="flex items-center gap-2 rounded-full p-0.5 pr-2 transition hover:bg-panel2">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand/40 to-accent/30 text-xs font-bold text-ink ring-1 ring-brand/50">{initials}</span>
        <ChevronDown size={14} className="hidden text-mute md:block" aria-hidden />
      </button>
      {menu === "account" && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 animate-page-in rounded-2xl border border-line bg-panel p-2 shadow-2xl">
          <div className="mb-1 rounded-xl bg-panel2/60 p-3">
            <p className="truncate text-sm font-semibold">{viewer.name}</p>
            <p className="text-xs text-mute">{roleLabel(viewer)}</p>
          </div>
          {viewer.isGuest && <Link href="/register" className="flex items-center gap-3 rounded-xl p-2.5 text-sm text-brand hover:bg-brand/10"><UserPlus size={16} aria-hidden /> Fiók létrehozása</Link>}
          {account.map((it) => (
            <Link key={it.href} href={it.href} className="flex items-center gap-3 rounded-xl p-2.5 text-sm text-mute transition-colors hover:bg-panel2 hover:text-ink"><it.icon size={16} aria-hidden />{it.label}</Link>
          ))}
          <form action="/auth/signout" method="post" className="mt-1 border-t border-line pt-1">
            <button className="flex w-full items-center gap-3 rounded-xl p-2.5 text-sm text-mute transition-colors hover:bg-bad/10 hover:text-bad"><LogOut size={16} aria-hidden /> {hu.nav.signOut}</button>
          </form>
        </div>
      )}
    </div>
  );

  const tabs = [
    { href: "/dashboard", label: "Főoldal", icon: LayoutDashboard },
    { href: "/map", label: "Térkép", icon: Map },
    { href: "/practice", label: "Gyakorlás", icon: Dumbbell, primary: true },
    { href: "/lessons", label: "Tananyag", icon: BookOpen }
  ];

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <ScrollHeader>
        <div ref={bar} className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:px-6">
          {brand}
          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Fő navigáció">
            {PRIMARY.map((p) => {
              const on = isActive(path, p.href);
              return <Link key={p.href} href={p.href} aria-current={on ? "page" : undefined}
                className={`relative rounded-lg px-3 py-2 text-sm font-bold transition-colors ${on ? "text-ink after:absolute after:inset-x-3 after:-bottom-0.5 after:h-[3px] after:rounded-full after:bg-brand" : "text-mute hover:text-ink"}`}>{p.label}</Link>;
            })}
            {dropdown({ key: "more", title: "Több", items: groups.flatMap((g) => g.items).filter((it) => it.href !== "/practice" && !PRIMARY.some((p) => p.href === it.href)) })}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {searchButton}
            {viewer.isGuest && <Link href="/register" className="btn hidden xl:inline-flex">Fiók létrehozása</Link>}
            {!path.startsWith("/practice") && <Link href="/practice" className="btn btn-primary hidden md:inline-flex"><Sparkles size={16} aria-hidden /> Gyakorlás</Link>}
            {accountMenu}
          </div>
        </div>
      </ScrollHeader>

      {children}

      {/* mobil alsó fülsáv */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-bg/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Gyors navigáció">
        <div className="mx-auto grid max-w-md grid-cols-5 items-end px-2 pt-1.5">
          {tabs.map((t) => {
            const on = isActive(path, t.href);
            return t.primary ? (
              <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className="-mt-6 flex flex-col items-center gap-1 pb-1.5 text-[11px] font-medium text-ink">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand to-accent text-white shadow-neon ring-4 ring-bg"><t.icon size={24} aria-hidden /></span>{t.label}
              </Link>
            ) : (
              <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={`flex flex-col items-center gap-1 py-1.5 text-[11px] transition-colors ${on ? "text-brand" : "text-mute"}`}>
                <t.icon size={21} aria-hidden className={on ? "" : ""} />{t.label}
              </Link>
            );
          })}
          <button type="button" onClick={() => setMenu("sheet")} aria-label="Menü megnyitása" aria-expanded={menu === "sheet"} className="flex flex-col items-center gap-1 py-1.5 text-[11px] text-mute">
            <Menu size={21} aria-hidden />Menü
          </button>
        </div>
      </nav>

      {/* mobil teljes menü: alulról felcsúszó lap */}
      {menu === "sheet" && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Navigáció">
          <div className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-sm" onClick={() => setMenu(null)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] animate-sheet-up overflow-y-auto rounded-t-3xl border-t border-line bg-panel p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" aria-hidden />
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand/40 to-accent/30 text-xs font-bold ring-1 ring-brand/50">{initials}</span>
                <div><p className="text-sm font-semibold">{viewer.name}</p><p className="text-xs text-mute">{roleLabel(viewer)}</p></div></div>
              <button className="btn px-3" aria-label="Menü bezárása" onClick={() => setMenu(null)}><X size={18} /></button>
            </div>
            {[...groups, { key: "account", title: hu.nav.groupManage, items: account }].map((g) => (
              <section key={g.key} className="mb-4">
                <h2 className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-mute">{g.title}</h2>
                <div className="grid grid-cols-3 gap-2">
                  {g.items.map((it) => {
                    const on = isActive(path, it.href);
                    return (
                      <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined}
                        className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center text-xs transition ${on ? "border-brand/50 bg-brand/10 text-brand" : "border-line bg-panel2/50 text-ink"}`}>
                        <it.icon size={20} aria-hidden className={on ? "" : "text-brand"} />{it.label}
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
            {viewer.isGuest && <Link href="/register" className="btn btn-primary mb-2 w-full"><UserPlus size={16} aria-hidden /> Fiók létrehozása</Link>}
            <form action="/auth/signout" method="post"><button className="btn w-full"><LogOut size={16} aria-hidden /> {hu.nav.signOut}</button></form>
          </div>
        </div>
      )}

      <CommandPalette open={palette} onClose={() => setPalette(false)} items={allItems} countries={countries} />
    </div>
  );
}
