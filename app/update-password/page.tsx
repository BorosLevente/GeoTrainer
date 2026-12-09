import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { authPageProps } from "@/lib/server/auth/page-props";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jelszó" };

export default async function Page() {
  const p = await authPageProps();
  return <Suspense><AuthForm kind="update" mode={p.mode} providers={p.providers} isGuest={p.isGuest} demoAccounts={p.demoAccounts} /></Suspense>;
}
