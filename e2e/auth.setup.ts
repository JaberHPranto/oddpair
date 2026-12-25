import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

/**
 * Saves a signed-in browser state for the flow specs. Run it once, headed,
 * and finish the Google sign-in by hand:
 *   E2E_SAVE_AUTH=1 pnpm exec playwright test auth.setup --headed
 */
test.skip(!process.env.E2E_SAVE_AUTH, "Set E2E_SAVE_AUTH=1 to save sign-in");

test("save host sign-in", async ({ page }) => {
  test.setTimeout(5 * 60_000);
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/(?:play|welcome)/u, { timeout: 5 * 60_000 });
  mkdirSync("e2e/.auth", { recursive: true });
  await page.context().storageState({ path: "e2e/.auth/host.json" });
});
