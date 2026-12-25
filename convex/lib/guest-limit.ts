import type { MutationCtx } from "../_generated/server";

/** New guest accounts allowed per hour across the whole app. */
export const GUEST_SIGNUPS_PER_HOUR = 300;
const HOUR_MS = 60 * 60 * 1000;

/**
 * Counts a new guest account against the hourly cap. Throws when the cap is
 * reached, which rolls back the sign-in that created the account. Convex
 * gives no client IP, so the cap is global; it sits far above real traffic
 * and only stops a script minting accounts in a loop.
 */
export async function countGuestSignup(ctx: MutationCtx, now = Date.now()) {
  const hour = Math.floor(now / HOUR_MS);
  const row = await ctx.db
    .query("guestSignups")
    .withIndex("hour", (q) => q.eq("hour", hour))
    .unique();
  const count = (row?.count ?? 0) + 1;
  if (count > GUEST_SIGNUPS_PER_HOUR) {
    throw new Error("TOO_MANY_GUESTS");
  }
  if (row) {
    await ctx.db.patch(row._id, { count });
  } else {
    await ctx.db.insert("guestSignups", { hour, count });
  }
}
