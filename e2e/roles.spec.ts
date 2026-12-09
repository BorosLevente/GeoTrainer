import { expect, test } from "@playwright/test";
import { apiPost, login } from "./helpers";

test("jogosultság: diák nem éri el az admin és moderációs felületet, az admin igen", async ({ page }) => {
  await login(page, "student");
  for (const p of ["/admin", "/moderation"]) {
    await page.goto(p);
    // A (app) csoport loading.tsx-e miatt a válasz streamelt, ezért a HTTP-státusz 200 lehet; a tartalom a 404-oldal (KNOWN_ISSUES.md).
    await expect(page.getByText("This page could not be found."), p).toBeVisible();
    await expect(page.getByRole("heading", { name: /Adminisztráció|Moderálás/ })).toHaveCount(0);
  }
  await login(page, "admin");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: /Adminisztráció/ })).toBeVisible();
});

test("közösségi beküldés → moderátori jóváhagyás (ellenőrzőlistával)", async ({ page }) => {
  await login(page, "admin");
  const { categoryId, countryId } = await page.evaluate(async () => {
    const cats = await (await fetch("/api/admin/crud/categories")).json() as { id: string }[];
    const cs = await (await fetch("/api/admin/crud/countries")).json() as { id: string; iso2: string }[];
    return { categoryId: cats[0].id, countryId: cs.find((c) => c.iso2 === "HU")!.id };
  });
  await login(page, "student");
  expect(await page.evaluate(async () => (await fetch("/api/admin/settings")).status)).toBe(403); // diák nem olvashat admin beállítást
  const prompt = `E2E tesztkérdés ${Date.now()}: melyik ország rendszámjele a H?`;
  expect(categoryId).toBeTruthy();
  const created = await apiPost(page, "/api/questions", {
    type: "multiple_choice", prompt, category_id: categoryId, difficulty: 1, certainty: "fact", country_ids: [countryId],
    explanation: "Magyarország nemzetközi gépjárműjelzése a H (bécsi egyezmény).", sources: [{ url: "https://en.wikipedia.org/wiki/International_vehicle_registration_code" }],
    options: [{ label: "Magyarország", is_correct: true }, { label: "Hollandia", is_correct: false }], license_grant: true
  });
  if (created.status !== 200) test.info().annotations.push({ type: "debug", description: JSON.stringify(created.json) });
  expect(created.status).toBe(200);
  const id = (created.json as { id: string }).id;
  expect((await apiPost(page, `/api/questions/${id}/transition`, { action: "submit" })).status).toBe(200);
  expect((await apiPost(page, `/api/questions/${id}/transition`, { action: "approve", checklist: {} })).status).toBe(403);

  await login(page, "moderator");
  await page.goto(`/moderation/${id}`);
  await expect(page.getByText(prompt)).toBeVisible();
  const approve = page.getByRole("button", { name: "Jóváhagyás", exact: true });
  await expect(approve).toBeDisabled();
  for (const box of await page.getByRole("group", { name: "Jóváhagyási ellenőrzőlista" }).getByRole("checkbox").all()) await box.check();
  await approve.click();
  await expect(page.getByText(/Jóváhagyva|approved/i).first()).toBeVisible();
});

test("tanár: osztály létrehozása meghívókóddal, diák csatlakozik", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/classes");
  await page.getByLabel("Új osztály neve").fill("E2E 9.B");
  await page.getByRole("button", { name: "Létrehozás" }).click();
  await page.getByRole("link", { name: /E2E 9\.B/ }).first().click();
  await expect(page).toHaveURL(/\/classes\/[0-9a-f-]{36}/);
  const code = (await page.getByTestId("invite-code").textContent())?.trim() ?? "";
  expect(code).toMatch(/^[A-Z0-9]{8}$/);
  await login(page, "student");
  await page.goto("/classes");
  await page.getByLabel("Csatlakozás meghívókóddal").fill(code);
  await page.getByRole("button", { name: "Csatlakozás" }).click();
  await expect(page.getByText("E2E 9.B").first()).toBeVisible();
});
