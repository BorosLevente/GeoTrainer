import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { authPageProps } from "@/lib/server/auth/page-props";

export const dynamic = "force-dynamic";
export const metadata = { title: "Regisztráció" };

export default async function Page() {
  const p = await authPageProps();
  if (p.signedIn) redirect("/dashboard");
  return <Suspense><AuthForm kind="register" mode={p.mode} providers={p.providers} isGuest={p.isGuest} demoAccounts={p.demoAccounts} /></Suspense>;
}
