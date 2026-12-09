import { expect, type Page } from "@playwright/test";

export const ACCOUNTS = {
  admin: { email: "admin@geotrainer.local", password: "Demo-Admin-2026" },
  moderator: { email: "moderator@geotrainer.local", password: "Demo-Moderator-2026" },
  teacher: { email: "tanar@geotrainer.local", password: "Demo-Tanar-2026" },
  student: { email: "diak@geotrainer.local", password: "Demo-Diak-2026" }
} as const;

export async function login(page: Page, who: keyof typeof ACCOUNTS) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByLabel("E-mail-cím").fill(ACCOUNTS[who].email);
  await page.getByLabel("Jelszó").fill(ACCOUNTS[who].password);
  await page.getByRole("button", { name: "Bejelentkezés", exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** API-hívás a böngésző sütijeivel (a szerver Origin-ellenőrzést végez a módosító kéréseken). */
export async function apiPost(page: Page, url: string, body: unknown) {
  return page.evaluate(async ([u, b]) => {
    const r = await fetch(u as string, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });
    return { status: r.status, json: await r.json().catch(() => null) };
  }, [url, body] as const);
}
