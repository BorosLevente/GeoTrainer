import { expect, test } from "@playwright/test";

test("nyitólap és bejelentkezési oldal betölt, a védett oldal átirányít", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard|\/login\?next=\/dashboard/);
  await expect(page.getByRole("heading", { name: "Bejelentkezés" })).toBeVisible();
});

test("vendég gyakorlás: kör indítása, szerveroldali visszajelzés, összesítő", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Folytatás vendégként" }).click();
  await expect(page).toHaveURL(/\/practice/);
  await page.goto("/practice?count=3");
  await page.getByRole("button", { name: "Kör indítása" }).click();
  await expect(page).toHaveURL(/\/practice\/[0-9a-f-]{36}/);
  for (let i = 0; i < 3; i++) {
    // a kör tartalma seedelt-véletlen: minden kérdéstípust kezelni kell
    const tf = page.getByRole("button", { name: /^Igaz/ });
    const textbox = page.getByRole("textbox", { name: "Válasz" });
    if (await tf.isVisible().catch(() => false)) await tf.click();
    else if (await textbox.isVisible().catch(() => false)) { await textbox.fill("teszt"); await page.getByRole("button", { name: "Válasz", exact: true }).click(); }
    else await page.keyboard.press("1");
    await expect(page.getByText(/Helyes!|Nem talált|Lejárt az idő/)).toBeVisible();
    await page.getByRole("button", { name: /Következő|Eredmények/ }).click();
  }
  await expect(page.getByText("kör vége")).toBeVisible();
  await expect(page.getByText(/\/ 3/)).toBeVisible();
});

test("vendégként minden fő oldal hiba nélkül betölt (ország-adatlap, tananyagok is)", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Folytatás vendégként" }).click();
  await expect(page).toHaveURL(/\/practice/);
  for (const p of ["/dashboard", "/countries", "/countries/hu", "/lessons", "/compare", "/map", "/favorites", "/stats", "/challenges", "/classes", "/assistant", "/settings"]) {
    await page.goto(p);
    await expect(page.getByRole("heading", { level: 1 }), p).toBeVisible();
    await expect(page.getByText("Váratlan hiba"), p).toHaveCount(0);
  }
  // kedvenc-gomb az ország-adatlapon (kliens-komponens szerveroldali listában)
  await page.goto("/countries/hu");
  await page.getByRole("button", { name: "Hozzáadás a kedvencekhez" }).first().click();
  await expect(page.getByRole("button", { name: "Eltávolítás a kedvencekből" }).first()).toBeVisible();
});
