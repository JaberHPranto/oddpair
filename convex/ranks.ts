import { v } from "convex/values";
import { dhakaMonth } from "../src/lib/dhaka-time";
import type { Doc } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { query } from "./_generated/server";
import { getViewer, toPublicProfile } from "./lib/viewer";

const TOP = 50;

function rowStats(row: Doc<"scores">) {
  return {
    points: row.points,
    wins: row.wins,
    draws: row.draws,
    losses: row.losses,
  };
}

async function rankOf(ctx: QueryCtx, row: Doc<"scores">) {
  const above = await ctx.db
    .query("scores")
    .withIndex("board", (q) =>
      q
        .eq("period", row.period)
        .eq("gameId", row.gameId)
        .eq("hidden", false)
        .gt("points", row.points)
    )
    .take(10_000);
  return above.length + 1;
}

/**
 * Ranks: top 50 visible players for this month (Dhaka) or all time, overall
 * or for one game, plus the viewer's own row even if they're hidden.
 */
export const board = query({
  args: {
    period: v.union(v.literal("month"), v.literal("all")),
    gameId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const period = args.period === "month" ? dhakaMonth(Date.now()) : "all";
    const gameId = args.gameId ?? "all";
    const rows = await ctx.db
      .query("scores")
      .withIndex("board", (q) =>
        q.eq("period", period).eq("gameId", gameId).eq("hidden", false)
      )
      .order("desc")
      .take(TOP);

    let rank = 0;
    let lastPoints = Number.POSITIVE_INFINITY;
    const entries = await Promise.all(
      rows.map((row, index) => {
        if (row.points < lastPoints) {
          rank = index + 1;
          lastPoints = row.points;
        }
        const position = rank;
        return ctx.db.get(row.userId).then((user) => ({
          rank: position,
          player: user ? toPublicProfile(user) : null,
          ...rowStats(row),
        }));
      })
    );

    const viewer = await getViewer(ctx);
    let me:
      | (ReturnType<typeof rowStats> & { rank: number | null; hidden: boolean })
      | null = null;
    if (viewer && !viewer.isAnonymous) {
      const mine = await ctx.db
        .query("scores")
        .withIndex("key", (q) =>
          q.eq("userId", viewer._id).eq("period", period).eq("gameId", gameId)
        )
        .unique();
      if (mine) {
        me = {
          ...rowStats(mine),
          rank: await rankOf(ctx, mine),
          hidden: mine.hidden,
        };
      }
    }
    return {
      period,
      gameId,
      entries: entries.filter((entry) => entry.player),
      me,
    };
  },
});
