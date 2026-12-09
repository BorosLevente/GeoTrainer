import "server-only";
import { z } from "zod";
import { mapsConfig } from "../config";

/**
 * Street View adapter (Master Spec 7). Két megvalósítás:
 *  - google: a hivatalos Street View Static API Metadata végpontja (lefedettség-ellenőrzés; a Google dokumentációja szerint
 *    a metaadat-kérés nem számít bele a fizetős kvótába – ellenőrizd az aktuális árlistán). A kulcs csak szerveroldalon él.
 *  - mock: kulcs nélkül; egyértelműen jelzi, hogy NEM valódi ellenőrzés történt.
 * A panorámát a böngésző a Maps JavaScript API-val jeleníti meg (külön, HTTP-referrerre korlátozott böngészőkulccsal).
 * Képet/panorámát nem tárolunk és nem gyorsítótárazunk (Google Maps Platform feltételei).
 */
export type CoverageResult =
  | { provider: "google"; status: "OK"; panoId: string; date: string | null; location: { lat: number; lng: number }; copyright: string | null }
  | { provider: "google"; status: "ZERO_RESULTS" | "NOT_FOUND" | "OVER_QUERY_LIMIT" | "REQUEST_DENIED" | "INVALID_REQUEST" | "UNKNOWN_ERROR" | "NETWORK_ERROR"; message: string }
  | { provider: "mock"; status: "MOCK"; message: string };

export interface StreetViewProvider { readonly name: "google" | "mock"; checkCoverage(lat: number, lng: number, radiusM?: number): Promise<CoverageResult> }

const metaSchema = z.object({
  status: z.string(), pano_id: z.string().optional(), date: z.string().optional(), copyright: z.string().optional(),
  location: z.object({ lat: z.number(), lng: z.number() }).optional(), error_message: z.string().optional()
});

export class GoogleStreetViewProvider implements StreetViewProvider {
  readonly name = "google" as const;
  constructor(private key: string, private fetchFn: typeof fetch = fetch) {}
  async checkCoverage(lat: number, lng: number, radiusM = 50): Promise<CoverageResult> {
    const url = new URL("https://maps.googleapis.com/maps/api/streetview/metadata");
    url.searchParams.set("location", `${lat},${lng}`);
    url.searchParams.set("radius", String(radiusM));
    url.searchParams.set("source", "outdoor");
    url.searchParams.set("key", this.key);
    try {
      const res = await this.fetchFn(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
      const m = metaSchema.parse(await res.json());
      if (m.status === "OK" && m.pano_id && m.location) return { provider: "google", status: "OK", panoId: m.pano_id, date: m.date ?? null, location: m.location, copyright: m.copyright ?? null };
      const known = ["ZERO_RESULTS", "NOT_FOUND", "OVER_QUERY_LIMIT", "REQUEST_DENIED", "INVALID_REQUEST"] as const;
      const status = (known as readonly string[]).includes(m.status) ? (m.status as (typeof known)[number]) : "UNKNOWN_ERROR";
      const messages: Record<string, string> = {
        ZERO_RESULTS: "Ezen a helyen nincs Street View-lefedettség.", NOT_FOUND: "A hely nem található.",
        OVER_QUERY_LIMIT: "Elérted a kvótakorlátot – próbáld később.", REQUEST_DENIED: "A kérés elutasítva: ellenőrizd az API-kulcsot és az engedélyezett API-kat.",
        INVALID_REQUEST: "Érvénytelen kérés (koordináták?).", UNKNOWN_ERROR: "Ismeretlen hiba a Google szolgáltatásnál."
      };
      return { provider: "google", status, message: messages[status] };
    } catch {
      return { provider: "google", status: "NETWORK_ERROR", message: "Hálózati hiba a Google Maps API elérésekor." };
    }
  }
}

export class MockStreetViewProvider implements StreetViewProvider {
  readonly name = "mock" as const;
  async checkCoverage(): Promise<CoverageResult> {
    return { provider: "mock", status: "MOCK", message: "Demo/mock mód: nincs GOOGLE_MAPS_SERVER_KEY, a lefedettség NEM lett ellenőrizve." };
  }
}

export function streetViewProvider(): StreetViewProvider {
  const { serverKey } = mapsConfig();
  return serverKey ? new GoogleStreetViewProvider(serverKey) : new MockStreetViewProvider();
}
/** A panorámás kérdések csak akkor kerülhetnek gyakorlásba, ha a böngészőkulcs megvan (különben megválaszolhatatlanok). */
export const mapsAvailable = () => !!mapsConfig().browserKey;
