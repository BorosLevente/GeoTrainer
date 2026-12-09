import { SettingsForm } from "@/components/SettingsForm";
import { PageHeader } from "@/components/ui";
import { isTeacher } from "@/lib/permissions";
import { getCtx } from "@/lib/server/auth/session";
import { isDemoMode } from "@/lib/server/config";
import { appSetting } from "@/lib/server/services/context";

export const metadata = { title: "Beállítások" };
export default async function Page() {
  const ctx = await getCtx();
  const v = ctx.viewer!;
  const [g, l] = await Promise.all([appSetting(ctx.store, "gamification_enabled", true), appSetting(ctx.store, "leaderboard_enabled", false)]);
  return (<><PageHeader eyebrow="Kezelés" title="Beállítások" />
    <SettingsForm displayName={v.displayName} email={v.email} isGuest={v.isGuest} isTeacher={isTeacher(v)} settings={v.settings} demoMode={isDemoMode()} gamificationGlobal={g} leaderboardGlobal={l} /></>);
}
