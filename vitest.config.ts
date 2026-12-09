import { defineConfig } from "vitest/config";
import path from "path";
export default defineConfig({
  test: { include: ["tests/**/*.test.ts"], testTimeout: 30000 },
  resolve: {
    alias: {
      "@": path.resolve(__dirname),
      // a "server-only" csomag a Next.js szerverkomponensein kívül kivételt dob; a node-os egységtesztekben üres modul
      "server-only": path.resolve(__dirname, "tests/helpers/server-only.ts")
    }
  }
});
