import { CountryBrowser } from "@/components/CountryBrowser";
import { PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth/session";
import { countryOverview } from "@/lib/server/services/explore";

export const metadata = { title: "Országok" };
export default async function Page() {
  const countries = await countryOverview(await getCtx());
  return (<><PageHeader eyebrow="Felfedezés" title="Országok" description="A tudásszint a saját válaszaidból számolódik. Gyakorlásban csak azok az országok szerepelnek, amelyekhez van jóváhagyott kérdés." /><CountryBrowser countries={countries} /></>);
}
