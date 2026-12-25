import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { query } from "./_generated/server";
import {
  getViewer,
  requireOnboardedPlayer,
  toPublicProfile,
} from "./lib/viewer";

type Row = Doc<"matchResults">;

const RESULT_KEY = { win: "wins", draw: "draws", loss: "losses" } as const;

function summarise(rows: Row[]) {
  const byGame = new Map<
    string,
    { wins: number; draws: number; losses: number }
  >();
  const totals = { games: rows.length, wins: 0, draws: 0, losses: 0 };
  for (const row of rows) {
    const game = byGame.get(row.gameId) ?? { wins: 0, draws: 0, losses: 0 };
    const key = RESULT_KEY[row.result];
    game[key] += 1;
    totals[key] += 1;
    byGame.set(row.gameId, game);
  }
  // Rows are newest first: the streak is the run of identical results at the top.
  let streak: { result: Row["result"]; length: number } | null = null;
  for (const row of rows) {
    if (!streak) {
      streak = { result: row.result, length: 1 };
    } else if (row.result === streak.result) {
      streak.length += 1;
    } else {
      break;
    }
  }
  let bestStreak = 0;
  let run = 0;
  for (const row of rows) {
    run = row.result === "win" ? run + 1 : 0;
    bestStreak = Math.max(bestStreak, run);
  }
  return {
    totals,
    streak,
    bestStreak,
    byGame: [...byGame.entries()].map(([gameId, counts]) => ({
      gameId,
      ...counts,
    })),
  };
}

async function resultsFor(
  ctx: QueryCtx,
  userId: Id<"users">,
  opponentId?: Id<"users">
) {
  if (opponentId) {
    return await ctx.db
      .query("matchResults")
      .withIndex("user_opponent", (q) =>
        q.eq("userId", userId).eq("opponentId", opponentId)
      )
      .order("desc")
      .take(500);
  }
  return await ctx.db
    .query("matchResults")
    .withIndex("user", (q) => q.eq("userId", userId))
    .order("desc")
    .take(1000);
}

/** Profile: my record across all duos. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user || user.isAnonymous) {
      return null;
    }
    const rows = await resultsFor(ctx, user._id);
    const all = await ctx.db
      .query("scores")
      .withIndex("key", (q) =>
        q.eq("userId", user._id).eq("period", "all").eq("gameId", "all")
      )
      .unique();
    return { ...summarise(rows), points: all?.points ?? 0 };
  },
});

/** Duo page: head-to-head, per-game record, streaks, recent games. */
export const duo = query({
  args: { duoId: v.id("duos") },
  handler: async (ctx, { duoId }) => {
    const user = await requireOnboardedPlayer(ctx);
    const duoRow = await ctx.db.get(duoId);
    if (!duoRow || (duoRow.userA !== user._id && duoRow.userB !== user._id)) {
      return null;
    }
    const iAmA = duoRow.userA === user._id;
    const partnerId = iAmA ? duoRow.userB : duoRow.userA;
    const [partner, rows] = await Promise.all([
      ctx.db.get(partnerId),
      resultsFor(ctx, user._id, partnerId),
    ]);
    return {
      partner: partner ? toPublicProfile(partner) : null,
      headToHead: {
        mine: iAmA ? duoRow.winsA : duoRow.winsB,
        theirs: iAmA ? duoRow.winsB : duoRow.winsA,
        draws: duoRow.draws,
      },
      ...summarise(rows),
      recent: rows.slice(0, 15).map((row) => ({
        sessionId: row.sessionId,
        gameId: row.gameId,
        result: row.result,
        at: row.at,
      })),
    };
  },
});
