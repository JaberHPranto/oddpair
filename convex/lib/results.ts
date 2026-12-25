import { getGame } from "../../src/features/games/catalog";
import { dhakaDay, dhakaMonth } from "../../src/lib/dhaka-time";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export function isHiddenFromRanks(user: Doc<"users"> | null) {
  return (
    !user ||
    user.role === "suspended" ||
    user.settings?.showOnLeaderboard === false
  );
}

/** Keeps a player's score rows in step with their visibility. */
export async function syncRankVisibility(
  ctx: MutationCtx,
  userId: Id<"users">
) {
  const user = await ctx.db.get(userId);
  const hidden = isHiddenFromRanks(user);
  const rows = await ctx.db
    .query("scores")
    .withIndex("user", (q) => q.eq("userId", userId))
    .collect();
  await Promise.all(
    rows
      .filter((row) => row.hidden !== hidden)
      .map((row) => ctx.db.patch(row._id, { hidden }))
  );
}

export const POINTS = { win: 3, draw: 1, loss: 0 } as const;
/** Anti-farming: counted games per opponent per Dhaka day. */
export const DAILY_CAP = 5;

type Result = keyof typeof POINTS;

async function bump(
  ctx: MutationCtx,
  userId: Id<"users">,
  period: string,
  gameId: string,
  result: Result
) {
  const row = await ctx.db
    .query("scores")
    .withIndex("key", (q) =>
      q.eq("userId", userId).eq("period", period).eq("gameId", gameId)
    )
    .unique();
  const delta = {
    points: POINTS[result],
    wins: result === "win" ? 1 : 0,
    draws: result === "draw" ? 1 : 0,
    losses: result === "loss" ? 1 : 0,
  };
  if (row) {
    await ctx.db.patch(row._id, {
      points: row.points + delta.points,
      wins: row.wins + delta.wins,
      draws: row.draws + delta.draws,
      losses: row.losses + delta.losses,
    });
  } else {
    const user = await ctx.db.get(userId);
    await ctx.db.insert("scores", {
      userId,
      period,
      gameId,
      ...delta,
      hidden: isHiddenFromRanks(user),
    });
  }
}

/**
 * Records a finished game for ranks and stats. Only competitive games between
 * two registered players count; one-phone games and guests never do. Each
 * player gets at most DAILY_CAP counted games per opponent per day.
 */
export async function recordResults(
  ctx: MutationCtx,
  session: Doc<"sessions">
) {
  const { seat0, seat1, winner } = session;
  if (
    !seat1 ||
    seat0 === seat1 ||
    winner === undefined ||
    session.mode === "together"
  ) {
    return;
  }
  if (!getGame(session.gameId).competitive) {
    return;
  }
  const [first, second] = await Promise.all([
    ctx.db.get(seat0),
    ctx.db.get(seat1),
  ]);
  if (!(first && second) || first.isAnonymous || second.isAnonymous) {
    return;
  }
  const already = await ctx.db
    .query("matchResults")
    .withIndex("session", (q) => q.eq("sessionId", session._id))
    .first();
  if (already) {
    return;
  }
  const now = Date.now();
  const day = dhakaDay(now);
  const month = dhakaMonth(now);
  const todays = await ctx.db
    .query("matchResults")
    .withIndex("user_opponent_day", (q) =>
      q.eq("userId", seat0).eq("opponentId", seat1).eq("day", day)
    )
    .collect();
  const counted = todays.filter((row) => row.counted).length < DAILY_CAP;

  const seats = [
    { userId: seat0, opponentId: seat1, seat: 0 as const },
    { userId: seat1, opponentId: seat0, seat: 1 as const },
  ];
  await Promise.all(
    seats.map(async ({ userId, opponentId, seat }) => {
      let result: Result = "draw";
      if (winner !== null) {
        result = winner === seat ? "win" : "loss";
      }
      await ctx.db.insert("matchResults", {
        userId,
        opponentId,
        sessionId: session._id,
        gameId: session.gameId,
        result,
        points: counted ? POINTS[result] : 0,
        counted,
        day,
        month,
        at: now,
      });
      if (counted) {
        for (const period of ["all", month]) {
          for (const gameId of ["all", session.gameId]) {
            // biome-ignore lint/performance/noAwaitInLoops: four small upserts, kept in order
            await bump(ctx, userId, period, gameId, result);
          }
        }
      }
    })
  );
}
