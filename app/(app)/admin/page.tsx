import Link from "next/link";
import { AdminTabs } from "@/components/AdminTabs";
import { Notice } from "@/components/Notice";
import { checkAdmin } from "@/lib/supabase/require-admin";

export default async function Page() {
  const check = await checkAdmin();
  if (check.status === "anonymous") return <Notice kind="error">A munkameneted lejárt. <Link className="underline" href="/login">Jelentkezz be újra.</Link></Notice>;
  if (check.status === "error") return <Notice kind="error">A jogosultság ellenőrzése nem sikerült. Próbáld újra később.</Notice>;
  if (check.status === "forbidden") return (<><h1 className="mb-4 text-2xl font-semibold">Nincs hozzáférés</h1><Notice kind="info">Ez az oldal csak adminisztrátoroknak érhető el.</Notice></>);
  return (<><h1 className="mb-6 text-2xl font-semibold">Adminisztráció</h1><AdminTabs /></>);
}
