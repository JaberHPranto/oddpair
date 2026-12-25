import type { Browser, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

/**
 * End-to-end flows against a real backend. Needs a configured Convex
 * deployment, `E2E_BACKEND=1`, and `e2e/.auth/host.json` from auth.setup.
 */
test.skip(!process.env.E2E_BACKEND, "Set E2E_BACKEND=1 with a live backend");

const HOST_STATE = "e2e/.auth/host.json";

async function tapCode(page: Page, code: string, submit: string) {
  for (const digit of code) {
    await page.getByRole("button", { name: digit, exact: true }).click();
  }
  await page.getByRole("button", { name: submit }).click();
}

async function hostPage(browser: Browser) {
  const context = await browser.newContext({ storageState: HOST_STATE });
  return context.newPage();
}

async function creditsLeft(page: Page) {
  await page.goto("/profile");
  const meter = page.getByRole("progressbar", {
    name: "AI credits left this month",
  });
  return Number(await meter.getAttribute("aria-valuenow"));
}

test("invite → guest joins → Code Breaker → result → sign-up prompt", async ({
  browser,
}) => {
  const host = await hostPage(browser);
  await host.goto("/games/code-breaker");
  await host.getByRole("button", { name: /Invite someone new/u }).click();
  await host.getByRole("button", { name: "Create invite" }).click();

  const qr = host.getByRole("img", { name: "QR code for the invite link" });
  await expect(qr).toBeVisible();
  const inviteUrl = await host.evaluate(() => {
    const link = document.querySelector<HTMLAnchorElement>('a[href*="/j/"]');
    return link?.href ?? "";
  });
  expect(inviteUrl).toContain("/j/");

  const guestContext = await browser.newContext();
  const guest = await guestContext.newPage();
  await guest.goto(inviteUrl);
  await guest.getByPlaceholder("Rizu").fill(`e2e${Date.now() % 100_000}`);
  await guest.getByRole("button", { name: "Join as guest" }).click();

  await tapCode(host, "1234", "Lock it in");
  await tapCode(guest, "5678", "Lock it in");
  await tapCode(host, "5678", "Guess");
  await tapCode(guest, "4321", "Guess");

  await expect(host.getByRole("heading", { level: 1 })).toContainText(/won/iu);
  await expect(
    guest.getByRole("button", { name: "Sign up to keep it" })
  ).toBeVisible();
});

test("Story Spark spends the host's credits", async ({ browser }) => {
  const host = await hostPage(browser);
  const before = await creditsLeft(host);
  test.skip(before < 2, "Host needs at least 2 credits");

  await host.goto("/games/story-spark");
  await host.getByRole("button", { name: /Start on this phone/u }).click();
  await expect(host.getByText(/WRITING…/u)).toBeVisible();
  // The AI's first scene settles the start cost (2 credits).
  await expect(host.getByText(/WRITING…/u)).toBeHidden({ timeout: 60_000 });

  expect(await creditsLeft(host)).toBe(before - 2);
});
