import { RoundRunner } from "@/components/practice/RoundRunner";
import { getCtx } from "@/lib/server/auth/session";
import { mapsConfig } from "@/lib/server/config";
import { orNotFound } from "@/lib/server/page";
import { loadCountries } from "@/lib/server/services/catalog";
import { getRound } from "@/lib/server/services/practice";

export const metadata = { title: "Gyakorlási kör" };

export default async function Page(props: { params: Promise<{ id: string }>; searchParams: Promise<{ note?: string }> }) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const ctx = await getCtx();
  const [round, countries] = await Promise.all([orNotFound(getRound(ctx, params.id)), loadCountries(ctx.store)]);
  return (
    <RoundRunner initial={round} note={searchParams.note?.slice(0, 300) ?? null} mapsKey={mapsConfig().browserKey || null}
      countries={countries.map((c) => ({ id: c.id, iso2: c.iso2, name: c.name_hu }))} />
  );
}
