import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

/**
 * Smoke specs run against a production build with no backend.
 * Flow specs (`*.flow.spec.ts`) need a configured Convex backend and saved
 * sign-in state; they skip themselves unless `E2E_BACKEND=1`.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    ...devices["Pixel 7"],
    baseURL,
    trace: "retain-on-failure",
    launchOptions: process.env.E2E_CHROME
      ? { executablePath: process.env.E2E_CHROME }
      : {},
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `pnpm start -p ${PORT}`,
        url: baseURL,
        reuseExistingServer: true,
        timeout: 60_000,
      },
});
