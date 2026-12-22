import { defineConfig, devices } from "@playwright/test";
import { PORT, serverEnv } from "./tests/e2e/support/env";


export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: true,
  workers: 3,
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 810 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `pnpm tsx tests/e2e/support/prepare-db.ts && pnpm db:migrate && pnpm db:seed && pnpm build && NODE_OPTIONS="--import ./tests/e2e/support/mock-discord.mjs" pnpm start -p ${PORT}`,
    env: serverEnv,
    url: `http://127.0.0.1:${PORT}/api/health`,
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
