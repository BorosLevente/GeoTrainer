import { afterEach, describe, expect, it } from "vitest";
import { getModeInfo } from "@/lib/server/config";

const KEYS = ["GEOTRAINER_DATA_MODE", "VERCEL", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"];
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
afterEach(() => { for (const k of KEYS) if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; });
const set = (o: Record<string, string | undefined>) => { for (const k of KEYS) delete process.env[k]; Object.assign(process.env, o); };

describe("futási mód kiválasztása", () => {
  it("kulcsok nélkül helyben demo", () => { set({}); expect(getModeInfo()).toEqual({ mode: "demo", error: null }); });
  it("Vercelen kulcsok nélkül NEM vált demóra (nyilvános demo jelszavak)", () => {
    set({ VERCEL: "1" });
    const m = getModeInfo(); expect(m.mode).toBe("supabase"); expect(m.error).toBeTruthy();
  });
  it("kikényszerített supabase hiányzó kulccsal hibát jelez; helykitöltő érték nem számít kulcsnak", () => {
    set({ GEOTRAINER_DATA_MODE: "supabase", NEXT_PUBLIC_SUPABASE_URL: "https://YOUR-PROJECT-REF.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "YOUR-ANON-KEY", SUPABASE_SERVICE_ROLE_KEY: "YOUR-SERVICE-ROLE-KEY" });
    expect(getModeInfo().error).toBeTruthy();
  });
  it("teljes kulcskészlettel supabase", () => {
    set({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "a".repeat(40), SUPABASE_SERVICE_ROLE_KEY: "b".repeat(40) });
    expect(getModeInfo()).toEqual({ mode: "supabase", error: null });
  });
});
