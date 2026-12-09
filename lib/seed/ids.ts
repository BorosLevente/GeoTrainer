import { createHash } from "crypto";

/** Determinisztikus, UUID-formátumú azonosító (v5-szerű, SHA-1 alapú): a seed újrafuttatható és a két tároló (demo/Supabase) ugyanazt az ID-t kapja. */
export function stableId(kind: string, key: string): string {
  const h = createHash("sha1").update(`geotrainer:${kind}:${key}`).digest("hex");
  const variant = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variant}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
