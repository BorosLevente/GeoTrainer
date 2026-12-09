import { Badge } from "@/components/ui";
const MAP: Record<string, { label: string; tone: "default" | "ok" | "bad" | "brand" | "warn" }> = {
  draft: { label: "Vázlat", tone: "default" }, pending_review: { label: "Moderálásra vár", tone: "warn" }, approved: { label: "Jóváhagyva", tone: "ok" },
  rejected: { label: "Elutasítva", tone: "bad" }, archived: { label: "Archiválva", tone: "default" }
};
export const statusLabel = (s: string) => MAP[s]?.label ?? s;
export function StatusBadge({ status }: { status: string }) { const m = MAP[status] ?? { label: status, tone: "default" as const }; return <Badge tone={m.tone}>{m.label}</Badge>; }
