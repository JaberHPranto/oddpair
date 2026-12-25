import { ConvexError, v } from "convex/values";
import { dhakaMonth, nextDhakaMonthStart } from "../src/lib/dhaka-time";
import { internalMutation, mutation, query } from "./_generated/server";
import { aiAvailability } from "./lib/budget";
import { creditCost } from "./lib/config";
import { adjustBonus, readBalance } from "./lib/credits";
import { getViewer, requireSuperUser } from "./lib/viewer";

/** My credits and whether AI games are on (Profile, Games, setup). */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const [user, availability, start, turn] = await Promise.all([
      getViewer(ctx),
      aiAvailability(ctx),
      creditCost(ctx, "story-spark", "start"),
      creditCost(ctx, "story-spark", "turn"),
    ]);
    const ai = availability.available
      ? { available: true as const }
      : {
          available: false as const,
          reason: availability.reason,
          restingUntil: availability.restingUntil,
        };
    const costs = { "story-spark": { start, turn } };
    if (!user || user.isAnonymous) {
      return { signedIn: false as const, ai, costs };
    }
    const balance = await readBalance(ctx, user._id);
    return {
      signedIn: true as const,
      ai,
      costs,
      monthlyLeft: balance.monthlyLeft,
      bonus: balance.bonus,
      resetsAt: nextDhakaMonthStart(Date.now()),
    };
  },
});

/** Super user: grant or remove bonus credits (yourself included). */
export const grantBonus = mutation({
  args: {
    userId: v.id("users"),
    amount: v.number(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, { userId, amount, note }) => {
    const admin = await requireSuperUser(ctx);
    if (
      !Number.isInteger(amount) ||
      amount === 0 ||
      Math.abs(amount) > 10_000
    ) {
      throw new ConvexError({ code: "INVALID_AMOUNT" });
    }
    const target = await ctx.db.get(userId);
    if (!target || target.isAnonymous) {
      throw new ConvexError({ code: "NOT_FOUND" });
    }
    const bonus = await adjustBonus(ctx, userId, amount, admin._id, note);
    await ctx.db.insert("auditLog", {
      actorId: admin._id,
      action: amount > 0 ? "credits.grant" : "credits.remove",
      target: userId,
      detail: { amount, note: note ?? null },
      at: Date.now(),
    });
    return { bonus };
  },
});

/**
 * Daily at 00:00 Dhaka. Monthly credits and the budget are keyed by month, so
 * the reset itself happens on first use; on the 1st this opens the new
 * month's budget row so AI games are back on for everyone.
 */
export const monthlyTick = internalMutation({
  args: {},
  handler: async (ctx) => {
    const month = dhakaMonth(Date.now());
    const existing = await ctx.db
      .query("aiBudget")
      .withIndex("month", (q) => q.eq("month", month))
      .unique();
    if (!existing) {
      await ctx.db.insert("aiBudget", { month, spentUsd: 0, alertsSent: [] });
    }
  },
});
