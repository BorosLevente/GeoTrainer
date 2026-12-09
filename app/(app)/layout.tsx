import { redirect } from "next/navigation";
import { ConfigNotice } from "@/components/ConfigNotice";
import { Sidebar } from "@/components/Sidebar";
import { hu } from "@/lib/i18n/dictionaries";
import { isAdmin, isModerator, isTeacher } from "@/lib/permissions";
import { getCtx } from "@/lib/server/auth/session";
import { getModeInfo } from "@/lib/server/config";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const mode = getModeInfo();
  if (mode.error) return <ConfigNotice message={mode.error} />;
  const ctx = await getCtx();
  const v = ctx.viewer;
  if (!v) redirect("/login");
  return (
    <div className="min-h-screen md:pl-64">
      <Sidebar viewer={{ name: v.displayName, isGuest: v.isGuest, isAdmin: isAdmin(v), isModerator: isModerator(v), isTeacher: isTeacher(v), level: null }} />
      {mode.mode === "demo" && (
        <div className="border-b border-amber-400/20 bg-amber-400/5 px-4 py-2 text-center text-xs text-amber-200/90" role="note">{hu.common.demoBanner}</div>
      )}
      {v.isGuest && (
        <div className="border-b border-brand/20 bg-brand/5 px-4 py-2 text-center text-xs text-brand" role="note">
          Vendégként gyakorolsz. <a href="/register" className="underline">Hozz létre fiókot</a>, hogy az eredményeid megmaradjanak és más eszközön is elérd őket.
        </div>
      )}
      <main id="main" className="mx-auto max-w-6xl p-4 pb-24 md:p-8">{children}</main>
    </div>
  );
}
