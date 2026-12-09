import { AlertTriangle } from "lucide-react";
export function ConfigNotice() {
  return (
    <div className="mx-auto mt-16 max-w-xl card">
      <div className="flex items-center gap-2 text-lg font-semibold"><AlertTriangle className="text-brand" /> A Supabase még nincs beállítva</div>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-mute">
        <li>Hozz létre egy Supabase-projektet (supabase.com).</li>
        <li>Futtasd sorrendben a <code>supabase/migrations</code> mind az 5 SQL-fájlját (0001–0005) az SQL Editorban.</li>
        <li>Másold a <code>.env.example</code> fájlt <code>.env.local</code> névre, és töltsd ki az URL-t és az anon kulcsot.</li>
        <li>Indítsd újra a fejlesztői szervert (<code>npm run dev</code>).</li>
      </ol>
      <p className="mt-3 text-sm text-mute">Részletek: README.md és docs/CLAUDE_HANDOFF.md.</p>
    </div>
  );
}
