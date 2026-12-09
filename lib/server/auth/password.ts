import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

/** Jelszó-hash (scrypt) a helyi demo-fiókokhoz. Supabase módban a jelszavakat a Supabase Auth kezeli. */
const N = 16384, R = 8, P = 1, LEN = 32;

export function hashPassword(password: string, salt: Buffer = randomBytes(16)): string {
  const hash = scryptSync(password, salt, LEN, { N, r: R, p: P });
  return `scrypt$${N}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [alg, n, saltB64, hashB64] = stored.split("$");
  if (alg !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = scryptSync(password, Buffer.from(saltB64, "base64"), expected.length, { N: Number(n), r: R, p: P });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
