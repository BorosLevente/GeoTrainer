import { AlertTriangle } from "lucide-react";

/** Hibás/hiányos konfiguráció (pl. GEOTRAINER_DATA_MODE=supabase kulcsok nélkül). Titkot nem jelenít meg. */
export function ConfigNotice({ message }: { message?: string | null }) {
  return (
    <div className="mx-auto mt-16 max-w-xl card">
      <div className="flex items-center gap-2 text-lg font-semibold"><AlertTriangle className="text-brand" /> Konfigurációs hiba</div>
      {message && <p className="mt-2 text-sm">{message}</p>}
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-mute">
        <li>Helyi kipróbáláshoz állítsd be: <code>GEOTRAINER_DATA_MODE=demo</code> (vagy hagyd üresen a Supabase-kulcsokat).</li>
        <li>Supabase-hez töltsd ki a <code>.env.local</code> fájlban a <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> és a szerveroldali kulcs értékét (docs/ENVIRONMENT_VARIABLES.md).</li>
        <li>Indítsd újra a szervert.</li>
      </ol>
      <p className="mt-3 text-sm text-mute">Részletek: docs/SETUP_GUIDE.md és docs/DATABASE_SETUP.md.</p>
    </div>
  );
}
