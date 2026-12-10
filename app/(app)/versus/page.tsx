import { Versus } from "@/components/guides/Versus";
import { PageHeader } from "@/components/ui";
import { guideCountryOptions } from "@/lib/server/services/guides";
import { getCtx } from "@/lib/server/auth/session";

export const metadata = { title: "Ország vs. ország" };
export default async function Page() {
  const opts = await guideCountryOptions(await getCtx());
  return (<><PageHeader eyebrow="Felfedezés" title="Ország vs. ország" description="Két ország jellegzetességei témánként egymás mellett – a legjobb módszer az összetéveszthető párokra (pl. Magyarország és Horvátország bollardjai)." /><Versus countries={opts} /></>);
}
