import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { internalMutation } from "./_generated/server";

export const GUEST_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const BATCH = 50;

/**
 * Deletes guest accounts (and their auth sessions) older than 7 days.
 * Guests who signed up with Google were upgraded and are no longer anonymous,
 * so they are never touched. Runs daily from `crons.ts`.
 */
const HOUR_MS = 60 * 60 * 1000;

export const deleteStaleGuests = internalMutation({
  args: { now: v.optional(v.number()) },
  handler: async (ctx, { now = Date.now() }) => {
    const cutoff = now - GUEST_RETENTION_MS;
    const guests = await ctx.db
      .query("users")
      .withIndex("isAnonymous", (q) => q.eq("isAnonymous", true))
      .filter((q) => q.lt(q.field("_creationTime"), cutoff))
      .take(BATCH);

    await Promise.all(guests.map((guest) => deleteGuest(ctx, guest._id)));
    // Hourly sign-up counters are only read for the current hour.
    const oldCounters = await ctx.db
      .query("guestSignups")
      .withIndex("hour", (q) => q.lt("hour", Math.floor(cutoff / HOUR_MS)))
      .take(BATCH);
    await Promise.all(oldCounters.map((row) => ctx.db.delete(row._id)));
    return { deleted: guests.length };
  },
});

export async function deleteGuest(ctx: MutationCtx, userId: Id<"users">) {
  const [sessions, accounts] = await Promise.all([
    ctx.db
      .query("authSessions")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .collect(),
    ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) => q.eq("userId", userId))
      .collect(),
  ]);
  const tokens = (
    await Promise.all(
      sessions.map((session) =>
        ctx.db
          .query("authRefreshTokens")
          .withIndex("sessionId", (q) => q.eq("sessionId", session._id))
          .collect()
      )
    )
  ).flat();
  await Promise.all(
    [...tokens, ...sessions, ...accounts].map((doc) => ctx.db.delete(doc._id))
  );
  await ctx.db.delete(userId);
}
