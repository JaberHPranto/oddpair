import { ConvexError, v } from "convex/values";
import { isReaction } from "../src/features/reactions/stickers";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { logAbuse } from "./lib/audit";
import { notifyUser } from "./lib/notify";
import { isTogether, requireSessionPlayer } from "./lib/play";
import { requireSessionPlayerOrNull } from "./lib/viewer";

export const REACTION_WINDOW_MS = 30_000;

async function reactionLimit(ctx: QueryCtx) {
  const row = await ctx.db
    .query("appConfig")
    .withIndex("key", (q) => q.eq("key", "reactionLimit"))
    .unique();
  return typeof row?.value === "number" ? row.value : 10;
}

/** Reaction packs switched on in the admin console. */
export const packs = query({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db
      .query("appConfig")
      .withIndex("key", (q) => q.eq("key", "reactionPacks"))
      .unique();
    return Array.isArray(row?.value)
      ? (row.value as string[])
      : ["duo", "mood"];
  },
});

/** Sends a sticker to the other player (10 per 30 s by default). */
export const send = mutation({
  args: { sessionId: v.id("sessions"), sticker: v.string() },
  handler: async (ctx, { sessionId, sticker }) => {
    const { user, session, seats } = await requireSessionPlayer(ctx, sessionId);
    if (!isReaction(sticker)) {
      throw new ConvexError({ code: "INVALID_REACTION" });
    }
    if (isTogether(session) || session.status === "cancelled") {
      throw new ConvexError({ code: "NO_REACTIONS_HERE" });
    }
    const now = Date.now();
    const limit = await reactionLimit(ctx);
    const recent = await ctx.db
      .query("reactions")
      .withIndex("user", (q) =>
        q.eq("userId", user._id).gt("at", now - REACTION_WINDOW_MS)
      )
      .take(limit);
    if (recent.length >= limit) {
      // Returned, not thrown, so the abuse log entry is kept.
      await logAbuse(ctx, "reaction-rate-limit", user._id);
      return {
        ok: false as const,
        message: "Easy there! Try again in a few seconds.",
      };
    }
    const seat = seats[0] ?? 0;
    await ctx.db.insert("reactions", {
      sessionId,
      userId: user._id,
      seat,
      sticker,
      at: now,
    });
    const to = seat === 0 ? session.seat1 : session.seat0;
    if (to) {
      await notifyUser(ctx, {
        userId: to,
        kind: "reaction",
        sessionId,
        body: `${user.username ? `@${user.username}` : (user.guestNickname ?? "Your opponent")} sent ${sticker.startsWith("mood-") || sticker.startsWith("duo-") ? "a sticker" : sticker}`,
      });
    }
    return { ok: true as const };
  },
});

/** The latest reactions in a game; the client pops up the new ones. */
export const recent = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const found = await requireSessionPlayerOrNull(ctx, sessionId);
    if (!found) {
      return [];
    }
    const rows = await ctx.db
      .query("reactions")
      .withIndex("session", (q) => q.eq("sessionId", sessionId))
      .order("desc")
      .take(6);
    return rows.map((row) => ({
      id: row._id,
      seat: row.seat,
      sticker: row.sticker,
      at: row.at,
    }));
  },
});
