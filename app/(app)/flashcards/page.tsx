import { Flashcards } from "@/components/guides/Flashcards";
import { PageHeader } from "@/components/ui";
import { guideCountryOptions } from "@/lib/server/services/guides";
import { getCtx } from "@/lib/server/auth/session";

export const metadata = { title: "Tanulókártyák" };
export default async function Page() {
  const opts = await guideCountryOptions(await getCtx());
  return (<><PageHeader eyebrow="Tanulás" title="Tanulókártyák" description="Az országútmutatók tippjei kártyákon. Gondold végig, fordítsd meg, és jelöld, amit már tudsz." /><Flashcards countries={opts} /></>);
}
