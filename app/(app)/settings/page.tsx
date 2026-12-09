import { SettingsForm } from "@/components/SettingsForm";
import { createClient } from "@/lib/supabase/server";
export default async function Page() {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser();
  const { data: p } = await sb.from("profiles").select("display_name").eq("id", user!.id).single();
  return (<><h1 className="mb-6 text-2xl font-semibold">Beállítások</h1><SettingsForm id={user!.id} name={p?.display_name ?? ""} email={user!.email ?? ""} /></>);
}
