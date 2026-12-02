import { v } from "convex/values";
import { isGameId } from "../src/features/games/catalog";
import { mutation, query } from "./_generated/server";
import { getViewer, requirePlayer } from "./lib/viewer";
import { vGameId } from "./schema";

const MAX_FAVORITES = 20;

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user || user.isAnonymous) {
      return [];
    }
    const row = await ctx.db
      .query("favorites")
      .withIndex("userId", (q) => q.eq("userId", user._id))
      .unique();
    return row?.gameIds ?? [];
  },
});

/** Saves the pinned games in order (star toggles and drag-to-reorder). */
export const set = mutation({
  args: { gameIds: v.array(vGameId) },
  handler: async (ctx, args) => {
    const user = await requirePlayer(ctx);
    const gameIds = [...new Set(args.gameIds)]
      .filter(isGameId)
      .slice(0, MAX_FAVORITES);
    const row = await ctx.db
      .query("favorites")
      .withIndex("userId", (q) => q.eq("userId", user._id))
      .unique();
    if (row) {
      await ctx.db.patch(row._id, { gameIds });
    } else {
      await ctx.db.insert("favorites", { userId: user._id, gameIds });
    }
    return gameIds;
  },
});
