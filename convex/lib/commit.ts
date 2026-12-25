import type { Seat } from "../../src/features/games/engine";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { notifyTurn } from "./notify";
import {
  ASYNC_TURN_TTL,
  engineFor,
  finishSession,
  initRound,
  matchResult,
} from "./play";

/** Schedules the async-mode timeout for the move that is now due. */
export async function scheduleTurnTimeout(
  ctx: MutationCtx,
  session: Doc<"sessions">,
  step: number
) {
  if (session.mode === "async") {
    await ctx.scheduler.runAfter(
      ASYNC_TURN_TTL,
      internal.sessions.timeoutTurn,
      {
        sessionId: session._id,
        round: session.round,
        step,
      }
    );
  }
}

/**
 * Stores an already-validated move and its resulting state: logs it, then
 * either continues the round, starts the next round or finishes the match.
 * Used for player moves and for AI results alike.
 */
export async function commitMove(
  ctx: MutationCtx,
  session: Doc<"sessions">,
  move: { seat: Seat; userId: Id<"users">; payload: unknown; state: unknown }
) {
  const engine = engineFor(session.gameId);
  const step = session.step + 1;
  await ctx.db.insert("moves", {
    sessionId: session._id,
    round: session.round,
    step,
    seat: move.seat,
    userId: move.userId,
    payload: move.payload,
  });

  const outcome = engine.outcome(move.state);
  const now = Date.now();
  if (!outcome) {
    await ctx.db.patch(session._id, {
      roundState: move.state,
      step,
      lastMoveAt: now,
    });
    await scheduleTurnTimeout(ctx, session, step);
    await notifyTurn(ctx, session, move.userId, engine.turn(move.state));
    return { roundOver: false, matchOver: false };
  }

  const rounds = [...session.rounds, { winner: outcome.winner }];
  const decided = matchResult(session.bestOf, rounds);
  if (decided !== undefined) {
    await ctx.db.patch(session._id, { roundState: move.state, step });
    await finishSession(ctx, session, decided, "played", rounds);
    return { roundOver: true, matchOver: true };
  }

  const next = { ...session, round: session.round + 1 };
  await ctx.db.patch(session._id, {
    rounds,
    round: next.round,
    step: 0,
    roundState: initRound(next),
    lastMoveAt: now,
  });
  await scheduleTurnTimeout(ctx, next, 0);
  return { roundOver: true, matchOver: false };
}
