"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { sanitizeProfileUpdate } from "@/lib/permissions";
const schema = z.object({ display_name: z.string().trim().min(2, "Legalább 2 karakter").max(40) });
export function SettingsForm({ id, name, email }: { id: string; name: string; email: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ display_name: string }>({ resolver: zodResolver(schema), defaultValues: { display_name: name } });
  async function onSubmit(v: { display_name: string }) {
    try {
      const { error } = await createClient().from("profiles").update(sanitizeProfileUpdate({ display_name: v.display_name })).eq("id", id);
      setMsg(error ? friendlyError(error, "A mentés") : "Mentve.");
    } catch (e) { setMsg(friendlyError(e, "A mentés")); }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card max-w-md space-y-4">
      <div><span className="label">E-mail-cím</span><p className="text-sm">{email}</p></div>
      <div><label className="label" htmlFor="dn">Megjelenített név</label><input id="dn" className="input" {...register("display_name")} />{errors.display_name && <p className="err">{errors.display_name.message}</p>}</div>
      {msg && <p role="status" className="text-sm text-mute">{msg}</p>}
      <button className="btn btn-primary" disabled={isSubmitting}>Mentés</button>
    </form>);
}
