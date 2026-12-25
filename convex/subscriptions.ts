import { v } from "convex/values";
import { internalMutation, internalQuery, mutation } from "./_generated/server";
import { ONLINE_WINDOW } from "./lib/play";
import { requireUser } from "./lib/viewer";

/** Saves this browser's push subscription for the signed-in user. */
export const subscribe = mutation({
  args: { endpoint: v.string(), p256dh: v.string(), auth: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (!args.endpoint.startsWith("https://")) {
      throw new Error("Invalid endpoint");
    }
    const existing = await ctx.db
      .query("pushSubscriptions")
      .withIndex("endpoint", (q) => q.eq("endpoint", args.endpoint))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, {
        userId: user._id,
        p256dh: args.p256dh,
        auth: args.auth,
      });
    } else {
      await ctx.db.insert("pushSubscriptions", { userId: user._id, ...args });
    }
  },
});

export const unsubscribe = mutation({
  args: { endpoint: v.string() },
  handler: async (ctx, { endpoint }) => {
    const user = await requireUser(ctx);
    const existing = await ctx.db
      .query("pushSubscriptions")
      .withIndex("endpoint", (q) => q.eq("endpoint", endpoint))
      .unique();
    if (existing?.userId === user._id) {
      await ctx.db.delete(existing._id);
    }
  },
});

/** Who to push to and whether they want it right now (read by the Node action). */
export const target = internalQuery({
  args: { userId: v.id("users"), sessionId: v.optional(v.id("sessions")) },
  handler: async (ctx, { userId, sessionId }) => {
    const user = await ctx.db.get(userId);
    if (!user || user.role === "suspended") {
      return null;
    }
    const [subscriptions, presence] = await Promise.all([
      ctx.db
        .query("pushSubscriptions")
        .withIndex("user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("presence")
        .withIndex("userId", (q) => q.eq("userId", userId))
        .unique(),
    ]);
    const online = Boolean(
      presence && Date.now() - presence.lastSeen < ONLINE_WINDOW
    );
    return {
      subscriptions: subscriptions.map(({ endpoint, p256dh, auth }) => ({
        endpoint,
        keys: { p256dh, auth },
      })),
      settings: user.settings ?? null,
      // Someone looking at this very game doesn't need a push about it.
      watching:
        online && sessionId !== undefined && presence?.sessionId === sessionId,
    };
  },
});

export const removeEndpoint = internalMutation({
  args: { endpoint: v.string() },
  handler: async (ctx, { endpoint }) => {
    const existing = await ctx.db
      .query("pushSubscriptions")
      .withIndex("endpoint", (q) => q.eq("endpoint", endpoint))
      .unique();
    if (existing) {
      await ctx.db.delete(existing._id);
    }
  },
});
