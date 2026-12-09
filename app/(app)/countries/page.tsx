import { CountryBrowser } from "@/components/CountryBrowser";
import { loadCatalog } from "@/lib/data";
import { Notice } from "@/components/Notice";
export default async function Page() {
  const { countries, error } = await loadCatalog();
  return (<><h1 className="mb-6 text-2xl font-semibold">Országok</h1>{error && <div className="mb-4"><Notice kind="error">{error}</Notice></div>}<CountryBrowser countries={countries} /></>);
}
