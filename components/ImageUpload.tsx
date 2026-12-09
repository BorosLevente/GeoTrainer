"use client";
/* eslint-disable @next/next/no-img-element */
import { useMemo, useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { IMAGE_MIME_EXT, validateImageFile } from "@/lib/questions";
import { Notice } from "./Notice";

export const IMAGE_BUCKET = "question-images";

/** Kép URL megadása vagy feltöltés a Supabase Storage-ba (csak admin tud írni a bucketbe; ezt a Storage-policy kényszeríti ki). */
export function ImageUpload({ value, onChange, alt, id }: { value: string; onChange: (url: string) => void; alt?: string; id?: string }) {
  const sb = useMemo(() => createClient(), []);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);

  async function upload(file: File) {
    setErr(null);
    const problem = validateImageFile(file);
    if (problem) return setErr(problem);
    setBusy(true);
    try {
      const { data: { user } } = await sb.auth.getUser();
      if (!user) return setErr("A munkameneted lejárt. Jelentkezz be újra.");
      const path = `${user.id}/${crypto.randomUUID()}.${IMAGE_MIME_EXT[file.type]}`;
      const { error } = await sb.storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
      if (error) {
        const m = error.message.toLowerCase();
        return setErr(m.includes("bucket") && m.includes("not found") ? "A képtároló (bucket) még nincs beállítva – lásd docs/SUPABASE_SETUP.md."
          : m.includes("row-level security") || m.includes("unauthorized") ? "A feltöltéshez adminjogosultság kell." : "A feltöltés nem sikerült. Próbáld újra.");
      }
      setBroken(false);
      onChange(sb.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl);
    } catch { setErr("A feltöltés nem sikerült (hálózati hiba?). Próbáld újra."); }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input id={id} className="input" placeholder="https://… (vagy tölts fel képet)" value={value} onChange={(e) => { setBroken(false); onChange(e.target.value); }} />
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} aria-label="Képfájl kiválasztása" />
        <button type="button" className="btn shrink-0" onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Feltöltés</button>
      </div>
      <p className="text-xs text-mute">JPEG, PNG vagy WebP, legfeljebb 2 MB.</p>
      {err && <Notice kind="error">{err}</Notice>}
      {value && (broken ? <Notice kind="error">A kép nem tölthető be erről az URL-ről.</Notice>
        : <img src={value} alt={alt || "Kép előnézete"} onError={() => setBroken(true)} className="max-h-64 w-full rounded-xl border border-line object-contain" />)}
    </div>
  );
}
