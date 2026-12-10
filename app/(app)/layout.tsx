import { PinoBuddy } from "@/components/mascot/PinoBuddy";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Info, UserPlus } from "lucide-react";
import { ConfigNotice } from "@/components/ConfigNotice";
import { AppShell } from "@/components/shell/AppShell";
import { hu } from "@/lib/i18n/dictionaries";
import { isAdmin, isModerator, isTeacher } from "@/lib/permissions";
import { getCtx } from "@/lib/server/auth/session";
import { getModeInfo } from "@/lib/server/config";
import { loadCountries } from "@/lib/server/services/catalog";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const mode = getModeInfo();
  if (mode.error) return <ConfigNotice message={mode.error} />;
  const ctx = await getCtx();
  const v = ctx.viewer;
  if (!v) redirect("/login");
  // a gyorskeresőhöz (gyorsítótárazott, közös adat)
  const countries = (await loadCountries(ctx.store)).map((c) => ({ iso2: c.iso2, name: c.name_hu }));
  return (
    <AppShell viewer={{ name: v.displayName, isGuest: v.isGuest, isAdmin: isAdmin(v), isModerator: isModerator(v), isTeacher: isTeacher(v) }} countries={countries}>
      <main id="main" className="mx-auto max-w-7xl px-4 pb-16 pt-6 md:px-6 md:pt-10">
        {(mode.mode === "demo" || v.isGuest) && (
          <div className="mb-6 flex flex-col gap-2">
            {mode.mode === "demo" && <p className="flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/5 px-4 py-2 text-xs text-amber-700" role="note"><Info size={14} aria-hidden className="shrink-0" />{hu.common.demoBanner}</p>}
            {v.isGuest && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand/20 bg-brand/5 px-4 py-2 text-xs text-brand" role="note">
                <span>Vendégként gyakorolsz. Hozz létre fiókot, hogy az eredményeid megmaradjanak és más eszközön is elérd őket.</span>
                <Link href="/register" className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline"><UserPlus size={14} aria-hidden /> Fiók létrehozása</Link>
              </div>
            )}
          </div>
        )}
        {children}
      </main>
    <PinoBuddy />
    </AppShell>
  );
}
