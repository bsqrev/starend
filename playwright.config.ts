import { defineConfig, devices } from "@playwright/test";
import "dotenv/config";
import { assertLocalDatabases } from "./src/lib/local-db";

// Before anything starts, including the dev server below: refuse unless every database URL is local.
assertLocalDatabases(process.env);

const PORT = Number(process.env.E2E_PORT ?? 3100);
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./.e2e-results",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `pnpm exec next dev -p ${PORT}`,
    url: `${BASE_URL}/admin/login`,
    // Never adopt a server someone else started: it could be pointed at a different database than the one the
    // setup just checked, and the retention test would not be exercising the batch size set below.
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NEXT_PUBLIC_APP_URL: BASE_URL, BETTER_AUTH_URL: BASE_URL, CRON_SECRET: "e2e-placeholder-cron-secret", RETENTION_BATCH: "2" },
  },
});
