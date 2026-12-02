import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireUser } from "./lib/viewer";

/**
 * Called every ~25 s while the app is open (and on typing changes).
 * Someone is "online" if seen in the last minute.
 */
export const heartbeat = mutation({
  args: {
    sessionId: v.optional(v.id("sessions")),
    typing: v.optional(v.boolean()),
  },
  handler: async (ctx, { sessionId, typing = false }) => {
    const user = await requireUser(ctx);
    const existing = await ctx.db
      .query("presence")
      .withIndex("userId", (q) => q.eq("userId", user._id))
      .unique();
    const next = { lastSeen: Date.now(), sessionId, typing };
    if (existing) {
      await ctx.db.patch(existing._id, next);
    } else {
      await ctx.db.insert("presence", { userId: user._id, ...next });
    }
  },
});
