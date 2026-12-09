import { defineConfig } from "vitest/config";
import path from "path";
// Valódi Supabase ellen futó RLS/integrációs tesztek – külön a mockolt egységtesztektől (lásd docs/TESTING.md).
export default defineConfig({
  test: { include: ["tests-integration/**/*.test.ts"], testTimeout: 30000, hookTimeout: 60000, fileParallelism: false },
  resolve: { alias: { "@": path.resolve(__dirname) } }
});
