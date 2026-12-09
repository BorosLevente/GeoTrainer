import { createHash, randomBytes, randomUUID } from "crypto";
import { z } from "zod";
import { AppError, badRequest } from "../errors";
import type { DataStore } from "../store/types";
import { hashPassword, verifyPassword } from "./password";

/**
 * Helyi demo-hitelesítés (csak GEOTRAINER demo módban). Valódi külső belépést NEM színlel:
 * a Google/Discord gombok demo módban nem jelennek meg (Master Spec / CLAUDE_INSTRUCTIONS 9).
 * Munkamenet: véletlen token httpOnly sütiben, az adatbázisban csak a SHA-256 hash-e.
 */
export const SESSION_DAYS = 30;
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export const demoRegisterSchema = z.object({
  displayName: z.string().trim().min(2, "Legalább 2 karakter").max(40),
  email: z.string().trim().toLowerCase().email("Érvénytelen e-mail-cím"),
  password: z.string().min(8, "Legalább 8 karakter").max(200),
  keepGuestData: z.boolean().default(true)
});
export const demoLoginSchema = z.object({ email: z.string().trim().toLowerCase().email("Érvénytelen e-mail-cím"), password: z.string().min(1).max(200) });

async function newSession(store: DataStore, userId: string, now: Date): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await store.insert("demo_sessions", { token_hash: hashToken(token), user_id: userId, expires_at: new Date(now.getTime() + SESSION_DAYS * 86_400_000).toISOString(), created_at: now.toISOString() });
  return token;
}

export async function demoLogin(store: DataStore, raw: unknown, now: Date): Promise<{ token: string; userId: string }> {
  const { email, password } = demoLoginSchema.parse(raw);
  const acc = await store.first("demo_accounts", { email });
  // azonos üzenet ismeretlen e-mailre és rossz jelszóra (felhasználó-felderítés ellen)
  if (!acc || !verifyPassword(password, acc.password_hash)) throw new AppError(401, "Hibás e-mail-cím vagy jelszó.", "invalid_credentials");
  return { token: await newSession(store, acc.id, now), userId: acc.id };
}

/** Regisztráció; vendégként bejelentkezve (és keepGuestData esetén) a vendégfiók alakul át – az eredmények megmaradnak. */
export async function demoRegister(store: DataStore, raw: unknown, now: Date, currentGuestId: string | null): Promise<{ token: string; userId: string; transferred: boolean }> {
  const v = demoRegisterSchema.parse(raw);
  if (await store.first("demo_accounts", { email: v.email })) throw badRequest("Ezzel az e-mail-címmel nem lehet regisztrálni. Próbálj bejelentkezni.");
  const guest = currentGuestId ? await store.first("profiles", { id: currentGuestId, is_guest: true }) : null;
  let userId: string;
  let transferred = false;
  if (guest && v.keepGuestData) {
    userId = guest.id;
    await store.insert("demo_accounts", { id: userId, email: v.email, password_hash: hashPassword(v.password), created_at: now.toISOString() });
    await store.update("profiles", { id: userId }, { is_guest: false, display_name: v.displayName });
    transferred = true;
  } else {
    if (guest) await store.remove("profiles", { id: guest.id }); // a vendég nem kérte az átvitelt: az adatai törlődnek
    userId = randomUUID();
    await store.insert("demo_accounts", { id: userId, email: v.email, password_hash: hashPassword(v.password), created_at: now.toISOString() });
    await store.insert("profiles", { id: userId, display_name: v.displayName, role: "user", is_guest: false, settings: {} });
  }
  await store.remove("demo_sessions", { user_id: userId });
  return { token: await newSession(store, userId, now), userId, transferred };
}

export async function demoGuest(store: DataStore, now: Date): Promise<{ token: string; userId: string }> {
  const userId = randomUUID();
  await store.insert("profiles", { id: userId, display_name: "Vendég", role: "user", is_guest: true, settings: {} });
  return { token: await newSession(store, userId, now), userId };
}

export async function demoResolve(store: DataStore, token: string | undefined, now: Date): Promise<{ userId: string; email: string | null } | null> {
  if (!token) return null;
  const s = await store.first("demo_sessions", { token_hash: hashToken(token) });
  if (!s) return null;
  if (new Date(s.expires_at).getTime() <= now.getTime()) { await store.remove("demo_sessions", { token_hash: s.token_hash }); return null; }
  const acc = await store.first("demo_accounts", { id: s.user_id });
  return { userId: s.user_id, email: acc?.email ?? null };
}

export async function demoLogout(store: DataStore, token: string | undefined): Promise<void> {
  if (token) await store.remove("demo_sessions", { token_hash: hashToken(token) });
}

export async function demoChangePassword(store: DataStore, userId: string, current: string, next: string): Promise<void> {
  const acc = await store.first("demo_accounts", { id: userId });
  if (!acc || !verifyPassword(current, acc.password_hash)) throw new AppError(400, "A jelenlegi jelszó hibás.", "invalid_credentials");
  if (next.length < 8) throw badRequest("Az új jelszó legalább 8 karakter.");
  await store.update("demo_accounts", { id: userId }, { password_hash: hashPassword(next) });
  await store.remove("demo_sessions", { user_id: userId });
}
