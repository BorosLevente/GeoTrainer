import { redirect } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { ConfigNotice } from "@/components/ConfigNotice";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) return <ConfigNotice />;
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await sb.from("profiles").select("display_name, role").eq("id", user.id).single();
  return (
    <div className="min-h-screen md:pl-60">
      <Sidebar isAdmin={profile?.role === "admin"} name={profile?.display_name || user.email || ""} />
      <main className="mx-auto max-w-6xl p-4 pb-24 md:p-8">{children}</main>
    </div>
  );
}
