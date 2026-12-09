import { defineConfig, devices } from "@playwright/test";
import { rmSync } from "fs";
import path from "path";

/**
 * E2E tesztek demo módban, külön (eldobható) adatbázisfájllal: a fejlesztői .data/demo-db.json érintetlen marad.
 * Futtatás: npm run build && npm run test:e2e   (a webServer a lefordított alkalmazást indítja a 3100-as porton).
 */
const PORT = 3100;
const DB = path.join(".data", "e2e-db.json");
if (!process.env.TEST_WORKER_INDEX) rmSync(DB, { force: true }); // csak a fő folyamatban: minden futás tiszta seedről indul

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: `http://localhost:${PORT}`, locale: "hu-HU", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /smoke/ }
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { GEOTRAINER_DATA_MODE: "demo", GEOTRAINER_DEMO_DB: DB, GEOTRAINER_INSECURE_COOKIES: "true", NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}` }
  }
});
