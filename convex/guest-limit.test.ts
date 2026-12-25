// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { internal } from "./_generated/api";
import { countGuestSignup, GUEST_SIGNUPS_PER_HOUR } from "./lib/guest-limit";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const NOW = Date.UTC(2026, 11, 25, 10, 15);

test("guest sign-ups stop at the hourly cap and reset next hour", async () => {
  const t = convexTest(schema, modules);
  await t.run(async (ctx) => {
    for (let i = 0; i < GUEST_SIGNUPS_PER_HOUR; i += 1) {
      // biome-ignore lint/performance/noAwaitInLoops: counts must be sequential
      await countGuestSignup(ctx, NOW);
    }
  });
  await expect(t.run((ctx) => countGuestSignup(ctx, NOW))).rejects.toThrow(
    "TOO_MANY_GUESTS"
  );
  await t.run((ctx) => countGuestSignup(ctx, NOW + 60 * 60 * 1000));
});

test("the nightly sweep removes old sign-up counters", async () => {
  const t = convexTest(schema, modules);
  await t.run((ctx) => countGuestSignup(ctx, NOW - 30 * 24 * 60 * 60 * 1000));
  await t.run((ctx) => countGuestSignup(ctx, NOW));
  await t.mutation(internal.guests.deleteStaleGuests, { now: NOW });
  const left = await t.run((ctx) => ctx.db.query("guestSignups").collect());
  expect(left).toHaveLength(1);
});
