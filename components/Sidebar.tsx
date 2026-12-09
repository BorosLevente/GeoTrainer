"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, Dumbbell, Globe2, LayoutDashboard, LogOut, Scale, Settings, Shield, Star } from "lucide-react";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/practice", label: "Gyakorlás", icon: Dumbbell },
  { href: "/compare", label: "Összehasonlítás", icon: Scale },
  { href: "/countries", label: "Országok", icon: Globe2 },
  { href: "/lessons", label: "Tananyagok", icon: BookOpen },
  { href: "/favorites", label: "Kedvencek", icon: Star },
  { href: "/stats", label: "Statisztikák", icon: BarChart3 },
  { href: "/settings", label: "Beállítások", icon: Settings }
];

export function Sidebar({ isAdmin, name }: { isAdmin: boolean; name: string }) {
  const path = usePathname();
  const all = isAdmin ? [...items, { href: "/admin", label: "Adminisztráció", icon: Shield }] : items;
  const link = (it: (typeof items)[number], mobile = false) => {
    const on = path.startsWith(it.href);
    return (
      <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined}
        className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${mobile ? "min-w-[4.5rem] flex-col gap-1 text-[11px]" : ""} ${on ? "bg-brand/10 text-brand" : "text-mute hover:bg-panel2 hover:text-ink"}`}>
        <it.icon size={mobile ? 18 : 18} />{it.label}
      </Link>
    );
  };
  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-panel p-4 md:flex">
        <div className="mb-6 flex items-center gap-2 px-2 text-lg font-semibold"><Globe2 className="text-accent" /> GeoGuessr Trainer</div>
        <nav className="flex flex-1 flex-col gap-1">{all.map((i) => link(i))}</nav>
        <div className="border-t border-line pt-3">
          <p className="truncate px-2 pb-2 text-xs text-mute">{name}</p>
          <form action="/auth/signout" method="post"><button className="btn w-full"><LogOut size={16} /> Kijelentkezés</button></form>
        </div>
      </aside>
      <nav className="fixed inset-x-0 bottom-0 z-20 flex overflow-x-auto border-t border-line bg-panel p-1 md:hidden" aria-label="Fő navigáció">{all.map((i) => link(i, true))}</nav>
    </>
  );
}
