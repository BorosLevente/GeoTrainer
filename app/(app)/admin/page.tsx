import Link from "next/link";
import { notFound } from "next/navigation";
import { SettingsToggles } from "@/components/admin/SettingsToggles";
import { TableEditor } from "@/components/admin/TableEditor";
import { TABLE_FIELDS } from "@/components/admin/fields";
import { UserRoles } from "@/components/admin/UserRoles";
import { PageHeader, Stat, fmtDate } from "@/components/ui";
import { isAdmin } from "@/lib/permissions";
import { getCtx } from "@/lib/server/auth/session";
import { getModeInfo, mapsConfig, aiConfig } from "@/lib/server/config";
import { adminList, getSettings, isAdminTable, listAudit, listUsers } from "@/lib/server/services/admin";

export const metadata = { title: "Adminisztráció" };
const TABS = [{ k: "overview", label: "Áttekintés" }, { k: "users", label: "Felhasználók" }, ...Object.entries(TABLE_FIELDS).map(([k, v]) => ({ k, label: v.title })), { k: "settings", label: "Beállítások" }, { k: "audit", label: "Napló" }];

export default async function Page(props: { searchParams: Promise<{ tab?: string }> }) {
  const searchParams = await props.searchParams;
  const ctx = await getCtx();
  if (!isAdmin(ctx.viewer)) notFound();
  const tab = TABS.some((t) => t.k === searchParams.tab) ? searchParams.tab! : "overview";
  let body: React.ReactNode = null;
  if (tab === "overview") {
    const s = ctx.store;
    const [users, approved, pending, attempts, reports] = await Promise.all([s.count("profiles"), s.count("questions", { status: "approved" }), s.count("questions", { status: "pending_review" }), s.count("attempts"), s.count("question_reports", { status: "open" })]);
    const mode = getModeInfo();
    body = (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Stat label="Felhasználók" value={users} /><Stat label="Jóváhagyott kérdés" value={approved} /><Stat label="Moderálásra vár" value={pending} tone={pending ? "brand" : undefined} />
          <Stat label="Összes válasz" value={attempts} /><Stat label="Nyitott jelentés" value={reports} tone={reports ? "bad" : undefined} />
        </div>
        <section className="card text-sm">
          <h2 className="mb-2 font-semibold">Integrációk állapota</h2>
          <ul className="space-y-1">
            <li>Adatréteg: <strong>{mode.mode === "demo" ? "helyi demo (fájl)" : "Supabase"}</strong></li>
            <li>Google Maps böngészőkulcs: {mapsConfig().browserKey ? "beállítva" : "nincs (Street View mód kikapcsolva)"}</li>
            <li>Google Maps szerverkulcs (lefedettség-ellenőrzés): {mapsConfig().serverKey ? "beállítva" : "nincs (mock ellenőrzés)"}</li>
            <li>AI-asszisztens kulcs: {aiConfig().apiKey ? "beállítva" : "nincs (szabályalapú mód)"}</li>
          </ul>
          <p className="mt-2 text-xs text-mute">A kulcsok értéke soha nem jelenik meg a felületen.</p>
        </section>
      </div>
    );
  } else if (tab === "users") body = <UserRoles users={await listUsers(ctx)} meId={ctx.viewer!.id} />;
  else if (tab === "settings") body = <SettingsToggles initial={await getSettings(ctx)} />;
  else if (tab === "audit") {
    const logs = await listAudit(ctx);
    body = (
      <div className="card overflow-x-auto p-0"><table className="table">
        <thead><tr><th>Időpont</th><th>Szereplő</th><th>Művelet</th><th>Elem</th></tr></thead>
        <tbody>{logs.map((l) => <tr key={l.id}><td className="whitespace-nowrap text-mute">{fmtDate(l.created_at, true)}</td><td>{l.actorName ?? "—"}</td><td>{l.action}</td><td className="text-xs text-mute">{l.entity}{l.entity_id ? ` · ${l.entity_id.slice(0, 8)}` : ""}</td></tr>)}
          {!logs.length && <tr><td colSpan={4} className="text-center text-mute">Még nincs naplóbejegyzés.</td></tr>}</tbody>
      </table></div>
    );
  } else if (isAdminTable(tab)) {
    const [rows, countries, categories, clues] = await Promise.all([adminList(ctx, tab), adminList(ctx, "countries"), adminList(ctx, "categories"), adminList(ctx, "clues")]);
    body = <TableEditor table={tab} rows={rows as never} refs={{
      countries: (countries as { id: string; name_hu: string }[]).map((c) => ({ id: c.id, label: c.name_hu })),
      categories: (categories as { id: string; name_hu: string }[]).map((c) => ({ id: c.id, label: c.name_hu })),
      clues: (clues as { id: string; title: string }[]).map((c) => ({ id: c.id, label: c.title }))
    }} />;
  }
  return (
    <>
      <PageHeader eyebrow="Kezelés" title="Adminisztráció" description="Minden módosítás naplózódik. Kérdéseket a Moderálás oldalon kezelhetsz." actions={<Link href="/moderation" className="btn">Moderálás</Link>} />
      <nav className="mb-5 flex flex-wrap gap-2" aria-label="Admin nézetek">
        {TABS.map((t) => <Link key={t.k} href={`/admin?tab=${t.k}`} className={`chip ${tab === t.k ? "chip-on" : ""}`} aria-current={tab === t.k ? "page" : undefined}>{t.label}</Link>)}
      </nav>
      {body}
    </>
  );
}
