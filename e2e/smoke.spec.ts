import AxeBuilder from "@axe-core/playwright";
import { expect, test as it, test } from "@playwright/test";

const PUBLIC_PAGES = ["/", "/about", "/terms", "/privacy", "/sign-in"];
const APP_PAGES = ["/play", "/games", "/ranks", "/profile", "/join"];
const LOCAL_PAGES = [
  "/offline",
  "/local/memory-match",
  "/local/code-breaker",
  "/local/connect-four",
  "/local/dots-boxes",
  "/local/sliding-puzzle",
  "/local/draw-together",
  "/local/truth-dare",
];

test.describe("pages", () => {
  for (const path of [...PUBLIC_PAGES, ...APP_PAGES, ...LOCAL_PAGES]) {
    it(`${path} loads with no axe violations`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBeLessThan(400);
      await expect(page.locator("h1").first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "best-practice"])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual(
        []
      );
    });
  }
});

test("security headers are sent", async ({ request }) => {
  const response = await request.get("/");
  const headers = response.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["strict-transport-security"]).toContain("max-age");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("manifest describes an installable app", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.name).toBe("OddPair");
  expect(manifest.display).toBe("standalone");
  const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes);
  expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
});

test("pages share a preview image", async ({ page }) => {
  await page.goto("/");
  const image = page.locator('meta[property="og:image"]');
  await expect(image).toHaveAttribute("content", /opengraph-image/u);
});

test("one-phone Code Breaker plays to a result offline", async ({
  page,
  context,
}) => {
  await page.goto("/local/code-breaker");
  await context.setOffline(true);
  const pad = async (code: string, submit: string) => {
    for (const digit of code) {
      await page.getByRole("button", { name: digit, exact: true }).click();
    }
    await page.getByRole("button", { name: submit }).click();
  };

  await page.getByRole("button", { name: /I'm Player 1/u }).click();
  await pad("1234", "Lock it in");
  await page.getByRole("button", { name: /I'm Player 2/u }).click();
  await pad("5678", "Lock it in");
  await page.getByRole("button", { name: /I'm Player 1/u }).click();
  await pad("5678", "Guess");
  // Player 2 gets the same number of guesses, so a quick crack is still a draw.
  await page.getByRole("button", { name: /I'm Player 2/u }).click();
  await pad("4321", "Guess");
  await expect(page.getByText("Player 1 wins!")).toBeVisible();
});
