import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";
const styles = { error: "border-bad/40 text-bad", success: "border-ok/40 text-ok", info: "border-line text-mute" } as const;
/** Egységes visszajelzés: hiba (role=alert), siker/info (role=status). A hibaüzenet már magyar és nem tartalmaz belső adatot. */
export function Notice({ kind = "info", children }: { kind?: keyof typeof styles; children: ReactNode }) {
  const Icon = kind === "error" ? AlertTriangle : kind === "success" ? CheckCircle2 : Info;
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`flex items-start gap-2 rounded-xl border bg-panel p-3 text-sm ${styles[kind]}`}>
      <Icon size={16} className="mt-0.5 shrink-0" /><div className="min-w-0">{children}</div>
    </div>
  );
}
