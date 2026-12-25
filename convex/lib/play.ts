import { ConvexError } from "convex/values";
import type { GameId } from "../../src/features/games/catalog";
import type { AnyGameEngine, Seat } from "../../src/features/games/engine";
import { getEngine } from "../../src/features/games/registry";
import { stepRng } from "../../src/features/games/rng";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { recordProgress } from "./progress";
import { recordResults } from "./results";
import { requireUser } from "./viewer";

type Ctx = QueryCtx | MutationCtx;

export const HOUR = 60 * 60 * 1000;
export const LINK_INVITE_TTL = 24 * HOUR;
export const CHALLENGE_TTL = 24 * HOUR;
export const LIVE_CHALLENGE_TTL = 10 * 60 * 1000;
export const ASYNC_TURN_TTL = 48 * HOUR;
export const ONLINE_WINDOW = 60 * 1000;

export function engineFor(gameId: GameId): AnyGameEngine {
  const engine = getEngine(gameId);
  if (!engine) {
    throw new ConvexError({ code: "GAME_NOT_PLAYABLE" });
  }
  return engine;
}

/** The seat a user plays, or null. In "together" mode the host plays both. */
export function seatsOf(session: Doc<"sessions">, userId: Id<"users">): Seat[] {
  const seats: Seat[] = [];
  if (session.seat0 === userId) {
    seats.push(0);
  }
  if (session.seat1 === userId) {
    seats.push(1);
  }
  return seats;
}

export function isTogether(session: Doc<"sessions">): boolean {
  return session.mode === "together";
}

/**
 * Loads a session the caller plays in. Guests can only ever reach sessions
 * they were seated in (via an invite or a rematch).
 */
export async function requireSessionPlayer(
  ctx: Ctx,
  sessionId: Id<"sessions">
) {
  const user = await requireUser(ctx);
  const session = await ctx.db.get(sessionId);
  if (!session) {
    throw new ConvexError({ code: "NOT_FOUND" });
  }
  const seats = seatsOf(session, user._id);
  if (seats.length === 0) {
    throw new ConvexError({ code: "NOT_A_PLAYER" });
  }
  return { user, session, seats };
}

export function majority(bestOf: number): number {
  return Math.floor(bestOf / 2) + 1;
}

export function roundWins(rounds: Doc<"sessions">["rounds"]): [number, number] {
  const wins: [number, number] = [0, 0];
  for (const round of rounds) {
    if (round.winner !== null) {
      wins[round.winner] += 1;
    }
  }
  return wins;
}

/** Fresh engine state for the session's current round. */
export function initRound(
  session: Pick<Doc<"sessions">, "gameId" | "config" | "seed" | "round">
) {
  return engineFor(session.gameId).init(
    session.config,
    session.round,
    stepRng(session.seed, session.round, 0)
  );
}

/** Decides the match after a round: winner seat, null (draw), or undefined (keep going). */
export function matchResult(
  bestOf: number,
  rounds: Doc<"sessions">["rounds"]
): Seat | null | undefined {
  const wins = roundWins(rounds);
  const needed = majority(bestOf);
  if (wins[0] >= needed) {
    return 0;
  }
  if (wins[1] >= needed) {
    return 1;
  }
  if (rounds.length >= bestOf) {
    if (wins[0] === wins[1]) {
      return null;
    }
    return wins[0] > wins[1] ? 0 : 1;
  }
  return undefined;
}

function orderPair(a: Id<"users">, b: Id<"users">): [Id<"users">, Id<"users">] {
  return a < b ? [a, b] : [b, a];
}

export async function findDuo(ctx: Ctx, a: Id<"users">, b: Id<"users">) {
  const [userA, userB] = orderPair(a, b);
  return await ctx.db
    .query("duos")
    .withIndex("pair", (q) => q.eq("userA", userA).eq("userB", userB))
    .unique();
}

/**
 * Records a finished match on the duo between two registered players,
 * creating the duo the first time. Guests and "together" games never count.
 */
export async function recordOnDuo(ctx: MutationCtx, session: Doc<"sessions">) {
  const { seat0, seat1, winner } = session;
  if (!seat1 || seat0 === seat1 || winner === undefined) {
    return;
  }
  const [first, second] = await Promise.all([
    ctx.db.get(seat0),
    ctx.db.get(seat1),
  ]);
  if (!(first && second) || first.isAnonymous || second.isAnonymous) {
    return;
  }
  const [userA, userB] = orderPair(seat0, seat1);
  const seatUsers = [seat0, seat1] as const;
  const winnerId = winner === null ? null : seatUsers[winner];
  const now = Date.now();
  const existing = await findDuo(ctx, seat0, seat1);
  const delta = {
    winsA: winnerId === userA ? 1 : 0,
    winsB: winnerId === userB ? 1 : 0,
    draws: winnerId === null ? 1 : 0,
  };
  if (existing) {
    await ctx.db.patch(existing._id, {
      winsA: existing.winsA + delta.winsA,
      winsB: existing.winsB + delta.winsB,
      draws: existing.draws + delta.draws,
      lastPlayedAt: now,
    });
  } else {
    await ctx.db.insert("duos", { userA, userB, ...delta, lastPlayedAt: now });
  }
}

export async function finishSession(
  ctx: MutationCtx,
  session: Doc<"sessions">,
  winner: Seat | null,
  endReason: "played" | "forfeit" | "timeout",
  rounds = session.rounds
) {
  const now = Date.now();
  await ctx.db.patch(session._id, {
    status: "finished",
    winner,
    endReason,
    rounds,
    finishedAt: now,
    lastMoveAt: now,
  });
  await recordOnDuo(ctx, { ...session, status: "finished", winner, rounds });
  await recordResults(ctx, { ...session, status: "finished", winner, rounds });
  await recordProgress(ctx, session);
}

/** Closes any open invite for a session (on start, cancel or expiry). */
export async function closeInvites(
  ctx: MutationCtx,
  sessionId: Id<"sessions">,
  status: "used" | "cancelled" | "expired"
) {
  const invites = await ctx.db
    .query("invites")
    .withIndex("sessionId", (q) => q.eq("sessionId", sessionId))
    .collect();
  await Promise.all(
    invites
      .filter((invite) => invite.status === "open")
      .map((invite) => ctx.db.patch(invite._id, { status }))
  );
}
