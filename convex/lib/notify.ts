import { getGame } from "../../src/features/games/catalog";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

type Kind =
  | "turn"
  | "joined"
  | "challenge"
  | "rematch"
  | "daily"
  | "reaction"
  | "announcement";

/** Queues a push; the Node action decides whether it actually goes out. */
export async function notifyUser(
  ctx: MutationCtx,
  args: {
    userId: Id<"users">;
    kind: Kind;
    body: string;
    sessionId?: Id<"sessions">;
    url?: string;
  }
) {
  await ctx.scheduler.runAfter(0, internal.push.notify, args);
}

export function nameOf(user: Doc<"users"> | null) {
  if (!user) {
    return "Someone";
  }
  return user.isAnonymous
    ? (user.guestNickname ?? "Your guest")
    : `@${user.username}`;
}

/** After a move: tell the player who now owes a move, if it's not the mover. */
export async function notifyTurn(
  ctx: MutationCtx,
  session: Doc<"sessions">,
  mover: Id<"users">,
  turn: unknown
) {
  if (session.mode === "together" || !(turn === 0 || turn === 1)) {
    return;
  }
  const next = turn === 0 ? session.seat0 : session.seat1;
  if (!next || next === mover) {
    return;
  }
  const moverDoc = await ctx.db.get(mover);
  await notifyUser(ctx, {
    userId: next,
    kind: "turn",
    sessionId: session._id,
    body: `${nameOf(moverDoc)} moved in ${getGame(session.gameId).name}`,
  });
}
