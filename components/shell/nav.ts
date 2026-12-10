import {
  BarChart3, Bot, BookOpen, Dumbbell, FilePlus2, Files, Globe2, GraduationCap, LayoutDashboard, Map, Scale, Settings, Shield, ShieldCheck, Star, Trophy, Route, Layers, Columns2 } from "lucide-react";
import { hu } from "@/lib/i18n/dictionaries";

export interface NavViewer { name: string; isGuest: boolean; isAdmin: boolean; isModerator: boolean; isTeacher: boolean }
export type NavItem = { href: string; label: string; desc: string; icon: typeof Globe2 };
export type NavGroup = { key: string; title: string; items: NavItem[] };

/** A navigáció egyetlen forrása (felső menü, mobil menü, keresőpaletta). */
export function navGroups(v: NavViewer): NavGroup[] {
  const n = hu.nav;
  return [
    { key: "learn", title: n.groupLearn, items: [
      { href: "/dashboard", label: n.dashboard, desc: "Haladásod és a következő lépések", icon: LayoutDashboard },
      { href: "/practice", label: n.practice, desc: "Kör indítása: válassz országot és módot", icon: Dumbbell },
      { href: "/campaign", label: "Kampány", desc: "Országról országra, egységtesztekkel", icon: Route },
      { href: "/flashcards", label: "Tanulókártyák", desc: "Útmutató-tippek kártyákon", icon: Layers },
      { href: "/stats", label: n.stats, desc: "Pontosság, trendek, összekeverések", icon: BarChart3 },
      { href: "/challenges", label: n.challenges, desc: "Napi kihívás, XP, jelvények", icon: Trophy }
    ] },
    { key: "explore", title: n.groupExplore, items: [
      { href: "/map", label: n.map, desc: "Kattints egy országra az útmutatójáért", icon: Map },
      { href: "/countries", label: n.countries, desc: "Ország-adatlapok és tudásszint", icon: Globe2 },
      { href: "/versus", label: "Ország vs. ország", desc: "Két ország témánként egymás mellett", icon: Columns2 },
      { href: "/compare", label: n.compare, desc: "Gyakran összetévesztett párok", icon: Scale },
      { href: "/lessons", label: n.lessons, desc: "Teljes országútmutatók", icon: BookOpen },
      { href: "/favorites", label: n.favorites, desc: "Elmentett tananyagaid", icon: Star },
      { href: "/assistant", label: n.assistant, desc: "Kérdezz a tananyagról", icon: Bot }
    ] },
    { key: "community", title: n.groupCommunity, items: [
      { href: "/classes", label: n.classes, desc: "Osztályok és feladatok", icon: GraduationCap },
      ...(!v.isGuest ? [
        { href: "/submit", label: n.submit, desc: "Saját kérdés javaslata", icon: FilePlus2 },
        { href: "/submissions", label: n.submissions, desc: "Beküldött kérdéseid állapota", icon: Files }
      ] : [])
    ] }
  ];
}

/** A profilmenü elemei (szerepkörtől függően). */
export function accountItems(v: NavViewer): NavItem[] {
  const n = hu.nav;
  return [
    ...(v.isModerator ? [{ href: "/moderation", label: n.moderation, desc: "Beküldések és jelentések", icon: ShieldCheck }] : []),
    ...(v.isAdmin ? [{ href: "/admin", label: n.admin, desc: "Tartalom, felhasználók, beállítások", icon: Shield }] : []),
    { href: "/settings", label: n.settings, desc: "Profil, adatvédelem, fiók", icon: Settings }
  ];
}

/** A felső sávban közvetlenül látható fő menüpontok (minden más a „Több” menüben). */
export const PRIMARY: { href: string; label: string }[] = [
  { href: "/dashboard", label: "Főoldal" }, { href: "/map", label: "Térkép" }, { href: "/lessons", label: "Tananyagok" }, { href: "/campaign", label: "Kampány" }
];

export const isActive = (path: string, href: string) => path === href || path.startsWith(`${href}/`);
export const roleLabel = (v: NavViewer) => v.isGuest ? hu.common.guest : v.isAdmin ? "Admin" : v.isModerator ? "Moderátor" : v.isTeacher ? "Tanár" : "Tanuló";
