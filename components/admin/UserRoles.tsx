"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Notice, fmtDate } from "@/components/ui";
import { api, errorText } from "@/lib/client/api";

interface U { id: string; display_name: string; role: string; is_guest: boolean; created_at: string; appRoles: string[] }
export function UserRoles({ users, meId }: { users: U[]; meId: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);
  async function toggle(u: U, role: "moderator" | "teacher") {
    setErr(null);
    try { await api(`/api/admin/users/${u.id}/roles`, { body: { role, grant: !u.appRoles.includes(role) } }); router.refresh(); } catch (e) { setErr(errorText(e)); }
  }
  const shown = users.filter((u) => !q || u.display_name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3">
      <input className="input max-w-xs" placeholder="Név szerinti szűrés" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Felhasználó keresése" />
      <p className="text-xs text-mute">Az admin szerep biztonsági okból csak SQL-ből adható (docs/DATABASE_SETUP.md). A felhasználók gyakorlási adatai itt sem láthatók.</p>
      {err && <Notice kind="error">{err}</Notice>}
      <div className="card overflow-x-auto p-0"><table className="table">
        <thead><tr><th>Név</th><th>Szerepek</th><th>Regisztrált</th><th>Moderátor</th><th>Tanár</th></tr></thead>
        <tbody>{shown.map((u) => (
          <tr key={u.id}>
            <td>{u.display_name}{u.id === meId && <span className="text-xs text-mute"> (te)</span>}</td>
            <td className="space-x-1">{u.role === "admin" && <Badge tone="brand">admin</Badge>}{u.is_guest && <Badge>vendég</Badge>}{u.appRoles.map((r) => <Badge key={r} tone="ok">{r}</Badge>)}</td>
            <td className="text-mute">{fmtDate(u.created_at)}</td>
            {(["moderator", "teacher"] as const).map((r) => (
              <td key={r}><input type="checkbox" aria-label={`${u.display_name}: ${r}`} disabled={u.is_guest} checked={u.appRoles.includes(r)} onChange={() => toggle(u, r)} /></td>
            ))}
          </tr>
        ))}</tbody>
      </table></div>
    </div>
  );
}
