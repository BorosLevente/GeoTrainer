"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { Notice } from "@/components/ui";
import { api, errorText } from "@/lib/client/api";
import type { UserSettings } from "@/types/domain";

interface Props { displayName: string; email: string | null; isGuest: boolean; isTeacher: boolean; settings: UserSettings; demoMode: boolean; gamificationGlobal: boolean; leaderboardGlobal: boolean }

export function SettingsForm({ displayName, email, isGuest, isTeacher, settings, demoMode, gamificationGlobal, leaderboardGlobal }: Props) {
  const router = useRouter();
  const [name, setName] = useState(displayName);
  const [s, setS] = useState<UserSettings>(settings);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pw, setPw] = useState({ current: "", next: "" });
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const wrap = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); setMsg({ ok: true, text: ok }); router.refresh(); } catch (e) { setMsg({ ok: false, text: errorText(e) }); }
    setBusy(false);
  };
  const toggle = (k: keyof UserSettings, label: string, text: string, disabled = false) => (
    <label className={`flex items-start justify-between gap-4 py-3 ${disabled ? "opacity-50" : ""}`}>
      <span><span className="text-sm font-medium">{label}</span><span className="block text-xs text-mute">{text}</span></span>
      <input type="checkbox" className="mt-1 h-5 w-5" disabled={disabled || busy} checked={k === "gamificationEnabled" ? s[k] !== false : !!s[k]}
        onChange={(e) => { const next = { ...s, [k]: e.target.checked }; setS(next); void wrap(() => api("/api/me/settings", { body: { [k]: e.target.checked } }), "Mentve."); }} />
    </label>
  );
  return (
    <div className="space-y-6">
      {msg && <Notice kind={msg.ok ? "success" : "error"}>{msg.text}</Notice>}
      <section className="card space-y-3">
        <h2 className="font-semibold">Profil</h2>
        <p className="text-sm text-mute">{isGuest ? "Vendégfiók – az adataid csak ezen a böngészőn érhetők el." : `E-mail: ${email ?? "—"}`}</p>
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void wrap(() => api("/api/me/settings", { body: { displayName: name } }), "Név mentve."); }}>
          <label htmlFor="dn" className="sr-only">Megjelenített név</label>
          <input id="dn" className="input max-w-xs" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          <button className="btn" disabled={busy || name.trim().length < 2}>Név mentése</button>
        </form>
      </section>
      <section className="card divide-y divide-line/60">
        <h2 className="pb-2 font-semibold">Gyakorlás</h2>
        {toggle("confidenceEnabled", "Magabiztosság jelölése alapértelmezetten", "Minden válasznál jelölöd, mennyire vagy biztos – így a statisztika a szerencsés tippeket is kimutatja.")}
        <label className="flex items-start justify-between gap-4 py-3">
          <span><span className="text-sm font-medium">Visszajelzés csak a kör végén</span><span className="block text-xs text-mute">Vizsgaszerű gyakorláshoz.</span></span>
          <input type="checkbox" className="mt-1 h-5 w-5" disabled={busy} checked={s.feedbackMode === "end"} onChange={(e) => { const v = e.target.checked ? "end" : "immediate"; setS({ ...s, feedbackMode: v }); void wrap(() => api("/api/me/settings", { body: { feedbackMode: v } }), "Mentve."); }} />
        </label>
        {toggle("gamificationEnabled", "XP, szintek, jelvények", gamificationGlobal ? "Kikapcsolva semmilyen pontszám vagy jelvény nem jelenik meg." : "Az adminisztrátor jelenleg kikapcsolta.", !gamificationGlobal)}
        {toggle("leaderboardOptIn", "Megjelenés a heti ranglistán", leaderboardGlobal ? "Csak a megjelenített neved és heti XP-d látszik mások számára." : "A ranglista jelenleg ki van kapcsolva.", isGuest || !leaderboardGlobal)}
      </section>
      {!isGuest && (
        <section className="card space-y-2">
          <h2 className="font-semibold">Tanári funkciók</h2>
          <p className="text-sm text-mute">Osztályt hozhatsz létre, feladatokat oszthatsz ki, és láthatod a diákok feladateredményeit (csak a kiosztott feladatokét).</p>
          <button className="btn" disabled={busy} onClick={() => wrap(() => api("/api/me/teacher", { body: { enable: !isTeacher } }), isTeacher ? "Tanári funkciók kikapcsolva." : "Tanári funkciók bekapcsolva.")}>{isTeacher ? "Kikapcsolás" : "Bekapcsolás"}</button>
        </section>
      )}
      {demoMode && !isGuest && (
        <section className="card space-y-3">
          <h2 className="font-semibold">Jelszó módosítása</h2>
          <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); void wrap(() => api("/api/auth/demo/password", { body: pw }), "Jelszó módosítva.").then(() => setPw({ current: "", next: "" })); }}>
            <input className="input" type="password" autoComplete="current-password" placeholder="Jelenlegi jelszó" aria-label="Jelenlegi jelszó" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
            <input className="input" type="password" autoComplete="new-password" placeholder="Új jelszó (min. 8)" aria-label="Új jelszó" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            <button className="btn" disabled={busy || !pw.current || pw.next.length < 8}>Módosítás</button>
          </form>
        </section>
      )}
      {!demoMode && !isGuest && <section className="card text-sm"><h2 className="mb-1 font-semibold">Jelszó</h2><a href="/update-password" className="text-brand hover:underline">Jelszó módosítása</a></section>}
      <section className="card space-y-3">
        <h2 className="font-semibold">Adataim</h2>
        <a href="/api/me/export" className="btn"><Download size={16} aria-hidden /> Összes adatom letöltése (JSON)</a>
        <div className="rounded-xl border border-bad/40 p-4">
          <p className="text-sm font-medium text-bad">Fiók végleges törlése</p>
          <p className="mt-1 text-xs text-mute">Törlődik a profilod, minden gyakorlási adatod, kedvenced, osztálytagságod és tanított osztályod. A beküldött kérdéseid szerző nélkül megmaradhatnak. A művelet nem vonható vissza.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input className="input max-w-[12rem]" placeholder="Írd be: TÖRLÉS" aria-label="Megerősítés" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
            <button className="btn btn-danger" disabled={busy || confirmText.trim().toUpperCase() !== "TÖRLÉS"} onClick={async () => {
              setBusy(true);
              try { await api("/api/me/delete", { body: { confirm: confirmText } }); router.replace("/"); router.refresh(); } catch (e) { setMsg({ ok: false, text: errorText(e) }); setBusy(false); }
            }}><Trash2 size={16} aria-hidden /> Fiók törlése</button>
          </div>
        </div>
      </section>
    </div>
  );
}
