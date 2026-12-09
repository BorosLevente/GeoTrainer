"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Globe2, UserRound } from "lucide-react";
import { api, errorText } from "@/lib/client/api";
import { friendlyError } from "@/lib/errors";
import { hu } from "@/lib/i18n/dictionaries";
import { loginSchema, newPasswordSchema, registerSchema, resetSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/client";

type Kind = "login" | "register" | "reset" | "update";
const schemas = { login: loginSchema, register: registerSchema, reset: resetSchema, update: newPasswordSchema };
const titles: Record<Kind, string> = { login: hu.auth.login, register: hu.auth.register, reset: "Jelszó-visszaállítás", update: "Új jelszó megadása" };

export interface AuthFormProps {
  kind: Kind; mode: "demo" | "supabase"; providers: ("google" | "discord")[];
  /** A látogató jelenleg vendég (regisztrációkor az adatai átvihetők). */
  isGuest?: boolean;
  demoAccounts?: { label: string; email: string; password: string }[];
}

const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard");

export function AuthForm({ kind, mode, providers, isGuest = false, demoAccounts = [] }: AuthFormProps) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(params.get("error") === "oauth" ? { ok: false, text: "A külső bejelentkezés nem sikerült. Próbáld újra, vagy használj e-mail-címet." } : null);
  const [busy, setBusy] = useState(false);
  const [keepGuest, setKeepGuest] = useState(true);
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<Record<string, string>>({ resolver: zodResolver(schemas[kind] as unknown as z.ZodType<Record<string, string>, Record<string, string>>) });

  const done = () => { router.replace(next); router.refresh(); };

  async function onSubmit(v: Record<string, string>) {
    setMsg(null);
    try {
      if (mode === "demo") {
        if (kind === "login") await api("/api/auth/demo/login", { body: { email: v.email, password: v.password } });
        else if (kind === "register") await api("/api/auth/demo/register", { body: { displayName: v.displayName, email: v.email, password: v.password, keepGuestData: keepGuest } });
        else return setMsg({ ok: false, text: "Demo módban nincs e-mail-küldés. Jelszót a Beállítások oldalon módosíthatsz." });
        return done();
      }
      const sb = createClient();
      const origin = window.location.origin;
      if (kind === "login") {
        const { error } = await sb.auth.signInWithPassword({ email: v.email, password: v.password });
        if (error) return setMsg({ ok: false, text: "Hibás e-mail-cím vagy jelszó." });
        done();
      } else if (kind === "register") {
        const { data: { user } } = await sb.auth.getUser();
        if (user?.is_anonymous && keepGuest) {
          // vendégfiók „előléptetése”: ugyanaz az azonosító, így a gyakorlási adatok megmaradnak
          const { error } = await sb.auth.updateUser({ email: v.email, password: v.password, data: { display_name: v.displayName } }, { emailRedirectTo: `${origin}/auth/callback` });
          if (error) return setMsg({ ok: false, text: friendlyError(error, "A regisztráció") });
          await api("/api/me/guest-upgraded", { body: { displayName: v.displayName } }).catch(() => null);
          return setMsg({ ok: true, text: "Elküldtük a megerősítő e-mailt. A megerősítés után az eddigi eredményeid a fiókodban maradnak." });
        }
        if (user?.is_anonymous) await sb.auth.signOut();
        const { data, error } = await sb.auth.signUp({ email: v.email, password: v.password, options: { data: { display_name: v.displayName }, emailRedirectTo: `${origin}/auth/callback` } });
        if (error) return setMsg({ ok: false, text: error.status === 422 || /already|registered/i.test(error.message) ? "Ezzel az e-mail-címmel nem lehet regisztrálni. Próbálj bejelentkezni, vagy állítsd vissza a jelszót." : friendlyError(error, "A regisztráció") });
        if (data.session) done();
        else setMsg({ ok: true, text: "Elküldtük a megerősítő e-mailt. Kattints a benne lévő linkre." });
      } else if (kind === "reset") {
        const { error } = await sb.auth.resetPasswordForEmail(v.email, { redirectTo: `${origin}/auth/callback?next=/update-password` });
        setMsg(error ? { ok: false, text: friendlyError(error, "A kérés") } : { ok: true, text: "Ha létezik ilyen fiók, elküldtük a visszaállító linket." });
      } else {
        const { error } = await sb.auth.updateUser({ password: v.password });
        if (error) return setMsg({ ok: false, text: friendlyError(error, "A jelszó módosítása") });
        router.replace("/dashboard");
      }
    } catch (e) { setMsg({ ok: false, text: errorText(e) }); }
  }

  async function guest() {
    setBusy(true); setMsg(null);
    try {
      if (mode === "demo") await api("/api/auth/demo/guest", { body: {} });
      else {
        const { error } = await createClient().auth.signInAnonymously();
        if (error) throw new Error("A vendég mód nincs engedélyezve a Supabase-projektben (Authentication → Anonymous sign-ins).");
      }
      router.replace("/practice"); router.refresh();
    } catch (e) { setMsg({ ok: false, text: errorText(e) }); setBusy(false); }
  }

  async function oauth(provider: "google" | "discord") {
    setBusy(true);
    const { error } = await createClient().auth.signInWithOAuth({ provider, options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
    if (error) { setMsg({ ok: false, text: "A külső bejelentkezés nem indítható. Ellenőrizd a szolgáltató beállítását (docs/OAUTH_SETUP.md)." }); setBusy(false); }
  }

  const f = (name: string, label: string, type = "text") => (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} type={type} className="input" aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-err` : undefined}
        autoComplete={type === "password" ? (kind === "login" ? "current-password" : "new-password") : name === "email" ? "email" : name === "displayName" ? "nickname" : "off"} {...register(name)} />
      {errors[name] && <p id={`${name}-err`} className="err">{String(errors[name]?.message)}</p>}
    </div>
  );
  const showAlt = kind === "login" || kind === "register";
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
      <Link href="/" className="mb-6 flex items-center gap-2 text-xl font-semibold">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent text-slate-950"><Globe2 size={20} aria-hidden /></span>{hu.appName}
      </Link>
      <h1 className="mb-1 text-2xl font-semibold">{titles[kind]}</h1>
      <p className="mb-6 text-sm text-mute">{kind === "register" ? "Ingyenes fiók: az eredményeid minden eszközön megmaradnak." : kind === "login" ? "Üdv újra! Folytasd ott, ahol abbahagytad." : " "}</p>
      {showAlt && providers.length > 0 && (
        <div className="mb-4 space-y-2">
          {providers.includes("google") && <button className="btn w-full" disabled={busy} onClick={() => oauth("google")}>{hu.auth.google}</button>}
          {providers.includes("discord") && <button className="btn w-full" disabled={busy} onClick={() => oauth("discord")}>{hu.auth.discord}</button>}
          <p className="py-1 text-center text-xs text-mute">vagy e-mail-címmel</p>
        </div>
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4" noValidate>
        {kind === "register" && f("displayName", hu.auth.name)}
        {kind !== "update" && f("email", hu.auth.email, "email")}
        {kind !== "reset" && f("password", kind === "update" ? "Új jelszó" : hu.auth.password, "password")}
        {kind === "register" && isGuest && (
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={keepGuest} onChange={(e) => setKeepGuest(e.target.checked)} />
            <span>Vendégként elért eredményeim átvitele az új fiókba</span></label>
        )}
        {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-sm text-ok" : "text-sm text-bad"}>{msg.text}</p>}
        <button className="btn btn-primary w-full" disabled={isSubmitting || busy}>{isSubmitting ? hu.common.loading : titles[kind]}</button>
      </form>
      {showAlt && !isGuest && (
        <button className="btn btn-ghost mt-3 w-full" disabled={busy} onClick={guest}><UserRound size={16} aria-hidden /> {hu.auth.guest}</button>
      )}
      <div className="mt-4 flex justify-between text-sm text-mute">
        {kind === "login" && <><Link href={`/register${next !== "/dashboard" ? `?next=${encodeURIComponent(next)}` : ""}`} className="hover:text-brand">{hu.auth.newAccount}</Link>{mode === "supabase" && <Link href="/reset-password" className="hover:text-brand">{hu.auth.forgot}</Link>}</>}
        {kind !== "login" && <Link href="/login" className="hover:text-brand">{hu.auth.haveAccount}</Link>}
      </div>
      {kind === "login" && demoAccounts.length > 0 && (
        <div className="card mt-6 text-sm">
          <p className="mb-2 font-medium">Demo fiókok (csak helyi demo módban)</p>
          <ul className="space-y-1">
            {demoAccounts.map((a) => (
              <li key={a.email}><button type="button" className="text-left text-brand hover:underline" onClick={() => { setValue("email", a.email); setValue("password", a.password); }}>
                {a.label}: <span className="font-mono text-xs">{a.email}</span></button></li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-mute">Kattints egy fiókra a kitöltéshez. A jelszavak a README-ben is szerepelnek; éles környezetben ezek a fiókok nem léteznek.</p>
        </div>
      )}
    </main>
  );
}
