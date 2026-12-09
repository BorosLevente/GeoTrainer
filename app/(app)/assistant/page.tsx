import { AssistantChat } from "@/components/AssistantChat";
import { PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth/session";
import { aiConfig } from "@/lib/server/config";
import { appSetting } from "@/lib/server/services/context";

export const metadata = { title: "Tanulási asszisztens" };
export default async function Page() {
  const ctx = await getCtx();
  const enabled = await appSetting(ctx.store, "ai_assistant_enabled", false);
  return (<><PageHeader eyebrow="Felfedezés" title="Tanulási asszisztens" description="Csak a GeoTrainer moderált, forrásolt tartalmára támaszkodik. A forrásolt tények és a modell által írt szöveg mindig külön jelenik meg." />
    <AssistantChat aiReady={enabled && !!aiConfig().apiKey} /></>);
}
