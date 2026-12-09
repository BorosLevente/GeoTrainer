"use client";
import { useState } from "react";
import { Notice } from "@/components/ui";
import { api, errorText } from "@/lib/client/api";

const LABELS: Record<string, { title: string; text: string }> = {
  gamification_enabled: { title: "Gamification", text: "XP, szintek, jelvények, napi kihívás (a felhasználók egyenként is kikapcsolhatják)." },
  leaderboard_enabled: { title: "Ranglista", text: "Csak a kifejezetten hozzájáruló (opt-in) felhasználók jelennek meg." },
  community_submissions_enabled: { title: "Közösségi beküldés", text: "Regisztrált felhasználók küldhetnek be kérdést moderálásra." },
  ai_assistant_enabled: { title: "AI-asszisztens", text: "Csak ANTHROPIC_API_KEY megléte esetén működik; kulcs nélkül szabályalapú terv látszik." }
};
export function SettingsToggles({ initial }: { initial: Record<string, boolean> }) {
  const [s, setS] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  async function toggle(key: string) {
    setErr(null);
    try { setS(await api<Record<string, boolean>>("/api/admin/settings", { body: { key, value: !s[key] } })); } catch (e) { setErr(errorText(e)); }
  }
  return (
    <div className="space-y-3">
      {err && <Notice kind="error">{err}</Notice>}
      {Object.keys(LABELS).map((k) => (
        <label key={k} className="card flex cursor-pointer items-start justify-between gap-4">
          <span><span className="font-medium">{LABELS[k].title}</span><span className="block text-sm text-mute">{LABELS[k].text}</span></span>
          <input type="checkbox" className="mt-1 h-5 w-5" checked={!!s[k]} onChange={() => toggle(k)} />
        </label>
      ))}
    </div>
  );
}
