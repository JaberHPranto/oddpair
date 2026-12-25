import type { Progress } from "../../src/features/accounts/looks";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/** Counts a finished game towards each registered player's unlocks. */
export async function recordProgress(
  ctx: MutationCtx,
  session: Doc<"sessions">
) {
  const seats = [...new Set([session.seat0, session.seat1])].filter(
    (id): id is Id<"users"> => id !== undefined
  );
  await Promise.all(
    seats.map(async (userId) => {
      const user = await ctx.db.get(userId);
      if (!user || user.isAnonymous) {
        return;
      }
      const row = await ctx.db
        .query("userProgress")
        .withIndex("userId", (q) => q.eq("userId", userId))
        .unique();
      if (!row) {
        await ctx.db.insert("userProgress", {
          userId,
          games: 1,
          gameIds: [session.gameId],
        });
        return;
      }
      const gameIds = row.gameIds.includes(session.gameId)
        ? row.gameIds
        : [...row.gameIds, session.gameId];
      await ctx.db.patch(row._id, { games: row.games + 1, gameIds });
    })
  );
}

function bestWinStreak(results: Doc<"matchResults">[]) {
  let best = 0;
  let run = 0;
  // Oldest first, so a streak reads in play order.
  for (const row of [...results].reverse()) {
    run = row.result === "win" ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Everything the unlocks look at, for one player. */
export async function progressFor(
  ctx: QueryCtx,
  userId: Id<"users">
): Promise<Progress> {
  const [row, asA, asB, daily, results] = await Promise.all([
    ctx.db
      .query("userProgress")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .unique(),
    ctx.db
      .query("duos")
      .withIndex("userA", (q) => q.eq("userA", userId))
      .take(100),
    ctx.db
      .query("duos")
      .withIndex("userB", (q) => q.eq("userB", userId))
      .take(100),
    ctx.db
      .query("dailyAnswers")
      .withIndex("user", (q) => q.eq("userId", userId))
      .take(100),
    ctx.db
      .query("matchResults")
      .withIndex("user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(1000),
  ]);
  const counted = results.filter((result) => result.counted);
  return {
    games: row?.games ?? 0,
    distinctGames: row?.gameIds.length ?? 0,
    partners: asA.length + asB.length,
    daily: daily.length,
    wins: counted.filter((result) => result.result === "win").length,
    bestStreak: bestWinStreak(counted),
  };
}
