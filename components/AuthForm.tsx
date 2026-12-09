"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { loginSchema, registerSchema, resetSchema, newPasswordSchema } from "@/lib/schemas";
import { ConfigNotice } from "./ConfigNotice";
import { friendlyError } from "@/lib/errors";

type Kind = "login" | "register" | "reset" | "update";
const schemas = { login: loginSchema, register: registerSchema, reset: resetSchema, update: newPasswordSchema };
const titles: Record<Kind, string> = { login: "Bejelentkezés", register: "Regisztráció", reset: "Jelszó-visszaállítás", update: "Új jelszó megadása" };

export function AuthForm({ kind }: { kind: Kind }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Record<string, string>>({ resolver: zodResolver(schemas[kind] as z.ZodTypeAny) });
  if (!isSupabaseConfigured()) return <ConfigNotice />;

  async function onSubmit(v: Record<string, string>) {
    const sb = createClient(); setMsg(null);
    const origin = window.location.origin;
    if (kind === "login") {
      const { error } = await sb.auth.signInWithPassword({ email: v.email, password: v.password });
      if (error) return setMsg({ ok: false, text: "Hibás e-mail-cím vagy jelszó." });
      router.replace("/dashboard"); router.refresh();
    } else if (kind === "register") {
      const { data, error } = await sb.auth.signUp({ email: v.email, password: v.password, options: { data: { display_name: v.displayName }, emailRedirectTo: `${origin}/auth/callback` } });
      if (error) return setMsg({ ok: false, text: error.status === 422 || /already|registered/i.test(error.message) ? "Ezzel az e-mail-címmel nem lehet regisztrálni. Próbálj bejelentkezni, vagy állítsd vissza a jelszót." : friendlyError(error, "A regisztráció") });
      if (data.session) { router.replace("/dashboard"); router.refresh(); }
      else setMsg({ ok: true, text: "Elküldtük a megerősítő e-mailt. Kattints a benne lévő linkre." });
    } else if (kind === "reset") {
      const { error } = await sb.auth.resetPasswordForEmail(v.email, { redirectTo: `${origin}/auth/callback?next=/update-password` });
      setMsg(error ? { ok: false, text: friendlyError(error, "A kérés") } : { ok: true, text: "Ha létezik ilyen fiók, elküldtük a visszaállító linket." });
    } else {
      const { error } = await sb.auth.updateUser({ password: v.password });
      if (error) return setMsg({ ok: false, text: friendlyError(error, "A jelszó módosítása") });
      router.replace("/dashboard");
    }
  }
  const f = (name: string, label: string, type = "text") => (
    <div><label className="label" htmlFor={name}>{label}</label>
      <input id={name} type={type} className="input" autoComplete={type === "password" ? (kind === "login" ? "current-password" : "new-password") : name === "email" ? "email" : "off"} {...register(name)} />
      {errors[name] && <p className="err">{String(errors[name]?.message)}</p>}</div>
  );
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="mb-1 text-2xl font-semibold">GeoGuessr Trainer</h1>
      <p className="mb-6 text-sm text-mute">{titles[kind]}</p>
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4" noValidate>
        {kind === "register" && f("displayName", "Név")}
        {kind !== "update" && f("email", "E-mail-cím", "email")}
        {kind !== "reset" && f("password", kind === "update" ? "Új jelszó" : "Jelszó", "password")}
        {msg && <p role="status" className={msg.ok ? "text-sm text-ok" : "text-sm text-bad"}>{msg.text}</p>}
        <button className="btn btn-primary w-full" disabled={isSubmitting}>{titles[kind]}</button>
      </form>
      <div className="mt-4 flex justify-between text-sm text-mute">
        {kind === "login" && <><Link href="/register" className="hover:text-brand">Új fiók</Link><Link href="/reset-password" className="hover:text-brand">Elfelejtett jelszó</Link></>}
        {kind !== "login" && <Link href="/login" className="hover:text-brand">Vissza a bejelentkezéshez</Link>}
      </div>
    </main>
  );
}
