import { ConvexError, v } from "convex/values";
import { getGame } from "../src/features/games/catalog";
import type { Seat } from "../src/features/games/engine";
import { otherSeat, SERVER_MOVE_TYPES } from "../src/features/games/engine";
import { stepRng } from "../src/features/games/rng";
import { generateInviteCode } from "../src/features/invites/code";
import type { AiGameId } from "../src/lib/ai/config";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internalMutation, mutation, query } from "./_generated/server";
import { assertCanStartAi, maybeRequestAi } from "./lib/ai-flow";
import { commitMove, scheduleTurnTimeout } from "./lib/commit";
import { nameOf, notifyUser } from "./lib/notify";
import {
  CHALLENGE_TTL,
  closeInvites,
  engineFor,
  findDuo,
  finishSession,
  initRound,
  isTogether,
  LINK_INVITE_TTL,
  LIVE_CHALLENGE_TTL,
  requireSessionPlayer,
  roundWins,
} from "./lib/play";
import {
  getViewer,
  requireOnboardedPlayer,
  toPublicProfile,
} from "./lib/viewer";
import { vBestOf, vGameId, vGameMode, vSeat } from "./schema";

async function uniqueCode(ctx: MutationCtx, attempt = 0): Promise<string> {
  const code = generateInviteCode();
  const clash = await ctx.db
    .query("invites")
    .withIndex("code", (q) => q.eq("code", code))
    .filter((q) => q.eq(q.field("status"), "open"))
    .first();
  if (!clash) {
    return code;
  }
  if (attempt > 5) {
    throw new ConvexError({ code: "CODE_SPACE_BUSY" });
  }
  return uniqueCode(ctx, attempt + 1);
}

async function isGameEnabled(
  ctx: MutationCtx,
  gameId: Doc<"sessions">["gameId"]
) {
  const setting = await ctx.db
    .query("gameSettings")
    .withIndex("gameId", (q) => q.eq("gameId", gameId))
    .unique();
  return setting?.enabled ?? true;
}

/** Matches won by each seat across a rematch chain ("Pranto 3 – 2 Rizu"). */
async function seriesScore(ctx: QueryCtx, session: Doc<"sessions">) {
  const rootId = session.seriesId ?? session._id;
  const [root, rematches] = await Promise.all([
    ctx.db.get(rootId),
    ctx.db
      .query("sessions")
      .withIndex("seriesId", (q) => q.eq("seriesId", rootId))
      .collect(),
  ]);
  const chain = root ? [root, ...rematches] : rematches;
  const seriesWins: [number, number] = [0, 0];
  let seriesDraws = 0;
  for (const match of chain) {
    if (match.status === "finished") {
      if (match.winner === null || match.winner === undefined) {
        seriesDraws += 1;
      } else {
        // Seats are kept across rematches, so seat indexes line up.
        seriesWins[match.winner] += 1;
      }
    }
  }

  return { wins: seriesWins, draws: seriesDraws, games: chain.length };
}

async function openInvite(ctx: QueryCtx, session: Doc<"sessions">) {
  if (session.status !== "waiting") {
    return null;
  }
  return await ctx.db
    .query("invites")
    .withIndex("sessionId", (q) => q.eq("sessionId", session._id))
    .filter((q) => q.eq(q.field("status"), "open"))
    .first();
}

/** The engine's view of the round for one seat, plus whose turn it is. */
function boardFor(session: Doc<"sessions">, seat: Seat | null) {
  const state = session.roundState;
  if (!state) {
    return { turn: null, waitingOn: [] as Seat[], board: null };
  }
  const engine = engineFor(session.gameId);
  const finished = session.status === "finished";
  return {
    turn: finished ? null : engine.turn(state),
    waitingOn: finished ? [] : engine.waitingOn(state),
    board: engine.view(state, seat, finished),
  };
}

/**
 * Server-owned parts of a config. Word Chain gets the super user's custom
 * pairs here, so clients can never inject their own.
 */
async function withServerConfig(
  ctx: MutationCtx,
  gameId: Doc<"sessions">["gameId"],
  config: Record<string, unknown>
) {
  if (gameId === "word-chain") {
    const custom = await ctx.db.query("customWords").take(2000);
    return { ...config, extraPairs: custom.map((row) => row.pair) };
  }
  const deck = QUESTION_DECKS[gameId];
  if (!deck) {
    return config;
  }
  const rows = await ctx.db
    .query("questions")
    .withIndex("deck", (q) => q.eq("deck", deck).eq("active", true))
    .take(500);
  const fits = rows.filter((row) => {
    if (gameId === "couple-trivia") {
      return (row.pack ?? "general") === config.pack;
    }
    if (gameId === "know-me") {
      return row.couple === (config.pack === "couple");
    }
    return true;
  });
  const extra =
    gameId === "know-me"
      ? fits.map((row) => ({ q: row.prompt, options: row.options }))
      : fits.map((row) => ({
          prompt: row.prompt,
          options: row.options,
          answer: row.answer,
        }));
  return { ...config, extra };
}

/** Admin question decks that feed each game. */
const QUESTION_DECKS: Partial<
  Record<Doc<"sessions">["gameId"], "this-or-that" | "know-me" | "trivia">
> = {
  "this-or-that": "this-or-that",
  "know-me": "know-me",
  "couple-trivia": "trivia",
};

/**
 * Starts a game. Only registered, onboarded players can host. Creates either
 * an open link/code invite or a direct challenge to a duo partner.
 */
export const create = mutation({
  args: {
    gameId: vGameId,
    mode: vGameMode,
    bestOf: vBestOf,
    config: v.any(),
    challengeUserId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const host = await requireOnboardedPlayer(ctx);
    const meta = getGame(args.gameId);
    const engine = engineFor(args.gameId);
    if (!(meta.playable && (await isGameEnabled(ctx, args.gameId)))) {
      throw new ConvexError({ code: "GAME_DISABLED" });
    }
    if (meta.usesAi) {
      await assertCanStartAi(ctx, host, args.gameId as AiGameId);
    }
    if (!meta.modes.includes(args.mode)) {
      throw new ConvexError({ code: "MODE_NOT_SUPPORTED" });
    }
    const parsed = engine.parseConfig(args.config);
    if (!parsed) {
      throw new ConvexError({ code: "INVALID_CONFIG" });
    }
    const config = await withServerConfig(ctx, args.gameId, parsed);
    if (args.challengeUserId) {
      if (args.mode === "together" || args.challengeUserId === host._id) {
        throw new ConvexError({ code: "INVALID_CHALLENGE" });
      }
      if (!(await findDuo(ctx, host._id, args.challengeUserId))) {
        throw new ConvexError({ code: "NOT_A_DUO" });
      }
    }

    const now = Date.now();
    const together = args.mode === "together";
    const base = {
      gameId: args.gameId,
      mode: args.mode,
      bestOf: args.bestOf,
      config,
      seed: `${now}-${Math.random().toString(36).slice(2)}`,
      seat0: host._id,
      round: 0,
      step: 0,
      rounds: [],
      lastMoveAt: now,
    };
    const sessionId = await ctx.db.insert("sessions", {
      ...base,
      status: together ? "playing" : "waiting",
      seat1: together ? host._id : undefined,
      roundState: together ? initRound(base) : undefined,
    });
    if (together) {
      await maybeRequestAi(ctx, sessionId);
      return { sessionId, code: null };
    }

    const challenge = Boolean(args.challengeUserId);
    const challengeTtl =
      args.mode === "live" ? LIVE_CHALLENGE_TTL : CHALLENGE_TTL;
    const ttl = challenge ? challengeTtl : LINK_INVITE_TTL;
    const code = await uniqueCode(ctx);
    const inviteId = await ctx.db.insert("invites", {
      code,
      sessionId,
      hostId: host._id,
      kind: challenge ? "challenge" : "link",
      toUserId: args.challengeUserId,
      status: "open",
      expiresAt: now + ttl,
    });
    await ctx.scheduler.runAt(now + ttl, internal.invites.expire, { inviteId });
    if (args.challengeUserId) {
      await notifyUser(ctx, {
        userId: args.challengeUserId,
        kind: "challenge",
        body: `@${host.username} challenged you to ${meta.name}`,
        url: "/play",
      });
    }
    return { sessionId, code };
  },
});

/**
 * Everything a player's screen needs. Secrets never leave the server: the
 * round state goes through the engine's `view`, which hides the other seat's
 * secrets until the round ends. In "together" mode the phone asks for the
 * seat that is about to play (`asSeat`), after the hand-over screen.
 */
export const view = query({
  args: { sessionId: v.id("sessions"), asSeat: v.optional(vSeat) },
  handler: async (ctx, { sessionId, asSeat }) => {
    const { user, session, seats } = await requireSessionPlayer(ctx, sessionId);
    const together = isTogether(session);
    const mySeat: Seat | null = together
      ? (asSeat ?? null)
      : (seats[0] ?? null);

    const [seat0, seat1, invite, rematch] = await Promise.all([
      ctx.db.get(session.seat0),
      session.seat1 ? ctx.db.get(session.seat1) : null,
      session.seat0 === user._id ? openInvite(ctx, session) : null,
      session.rematchId ? ctx.db.get(session.rematchId) : null,
    ]);

    const series = await seriesScore(ctx, session);

    return {
      id: session._id,
      gameId: session.gameId,
      mode: session.mode,
      bestOf: session.bestOf,
      config: session.config,
      status: session.status,
      mySeat,
      isHost: session.seat0 === user._id,
      players: [
        seat0 ? toPublicProfile(seat0) : null,
        seat1 && !together ? toPublicProfile(seat1) : null,
      ] as const,
      round: session.round,
      rounds: session.rounds,
      roundWins: roundWins(session.rounds),
      winner: session.winner ?? null,
      endReason: session.endReason ?? null,
      ...boardFor(session, mySeat),
      inviteCode: invite?.code ?? null,
      inviteKind: invite?.kind ?? null,
      inviteExpiresAt: invite?.expiresAt ?? null,
      series,
      rematch: rematch
        ? {
            id: rematch._id,
            status: rematch.status,
            awaitingSeat: rematch.awaitingSeat ?? null,
          }
        : null,
      awaitingSeat: session.awaitingSeat ?? null,
    };
  },
});

/** Sessions to continue (Home "your turn" card) — waiting or playing. */
export const active = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) {
      return [];
    }
    const lists = await Promise.all(
      (["waiting", "playing"] as const).flatMap((status) => [
        ctx.db
          .query("sessions")
          .withIndex("seat0_status", (q) =>
            q.eq("seat0", user._id).eq("status", status)
          )
          .collect(),
        ctx.db
          .query("sessions")
          .withIndex("seat1_status", (q) =>
            q.eq("seat1", user._id).eq("status", status)
          )
          .collect(),
      ])
    );
    const unique = new Map(
      lists.flat().map((session) => [session._id, session])
    );
    const sessions = [...unique.values()].sort(
      (a, b) => b.lastMoveAt - a.lastMoveAt
    );
    return await Promise.all(
      sessions.slice(0, 10).map(async (session) => {
        const mySeat: Seat = session.seat0 === user._id ? 0 : 1;
        const opponentId = mySeat === 0 ? session.seat1 : session.seat0;
        const opponent =
          opponentId && !isTogether(session)
            ? await ctx.db.get(opponentId)
            : null;
        const engine = engineFor(session.gameId);
        const turn = session.roundState
          ? engine.turn(session.roundState)
          : null;
        const waiting = session.roundState
          ? engine.waitingOn(session.roundState)
          : [];
        return {
          id: session._id,
          gameId: session.gameId,
          mode: session.mode,
          status: session.status,
          round: session.round,
          roundWins: roundWins(session.rounds),
          mySeat,
          opponent: opponent ? toPublicProfile(opponent) : null,
          myTurn:
            isTogether(session) ||
            turn === mySeat ||
            (turn === "both" && waiting.includes(mySeat)),
        };
      })
    );
  },
});

/** Applies a move. The server is the authority; the engine validates it. */
export const move = mutation({
  args: {
    sessionId: v.id("sessions"),
    payload: v.any(),
    seat: v.optional(vSeat),
  },
  handler: async (ctx, args) => {
    const { user, session, seats } = await requireSessionPlayer(
      ctx,
      args.sessionId
    );
    if (session.status !== "playing" || !session.roundState) {
      throw new ConvexError({ code: "NOT_PLAYING" });
    }
    const seat = isTogether(session) ? args.seat : seats[0];
    if (seat === undefined) {
      throw new ConvexError({ code: "SEAT_REQUIRED" });
    }
    const engine = engineFor(session.gameId);
    const parsed = engine.parseMove(args.payload);
    const type = (args.payload as { type?: unknown } | null)?.type;
    if (!parsed || (typeof type === "string" && SERVER_MOVE_TYPES.has(type))) {
      throw new ConvexError({
        code: "INVALID_MOVE",
        message: "That move isn't valid",
      });
    }
    const step = session.step + 1;
    const result = engine.applyMove(
      session.roundState,
      parsed,
      seat,
      stepRng(session.seed, session.round, step)
    );
    if (!result.ok) {
      throw new ConvexError({ code: "INVALID_MOVE", message: result.error });
    }

    const committed = await commitMove(ctx, session, {
      seat,
      userId: user._id,
      payload: args.payload,
      state: result.state,
    });
    await maybeRequestAi(ctx, session._id);
    return committed;
  },
});

/** Leaving a game in progress counts as a loss. */
export const forfeit = mutation({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const { session, seats } = await requireSessionPlayer(ctx, sessionId);
    if (session.status !== "playing") {
      throw new ConvexError({ code: "NOT_PLAYING" });
    }
    if (isTogether(session)) {
      await ctx.db.patch(session._id, {
        status: "cancelled",
        finishedAt: Date.now(),
      });
      return;
    }
    const seat = seats[0] as Seat;
    await finishSession(ctx, session, otherSeat(seat), "forfeit");
  },
});

/** Host cancels before anyone joined. */
export const cancel = mutation({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const { user, session } = await requireSessionPlayer(ctx, sessionId);
    if (session.status !== "waiting" || session.seat0 !== user._id) {
      throw new ConvexError({ code: "CANNOT_CANCEL" });
    }
    await ctx.db.patch(session._id, {
      status: "cancelled",
      finishedAt: Date.now(),
    });
    await closeInvites(ctx, session._id, "cancelled");
  },
});

/**
 * "Play again": a new match with the same players, settings and seats. The
 * other player accepts it (in "together" mode it starts straight away).
 * Guests can rematch: it keeps them inside the game they were invited to.
 */
export const rematch = mutation({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const { session, seats } = await requireSessionPlayer(ctx, sessionId);
    if (session.status !== "finished" || !session.seat1) {
      throw new ConvexError({ code: "NOT_FINISHED" });
    }
    if (session.rematchId) {
      return { sessionId: session.rematchId };
    }
    const together = isTogether(session);
    const now = Date.now();
    const seriesId = session.seriesId ?? session._id;
    const base = {
      gameId: session.gameId,
      mode: session.mode,
      bestOf: session.bestOf,
      config: session.config,
      seed: `${now}-${Math.random().toString(36).slice(2)}`,
      seat0: session.seat0,
      seat1: session.seat1,
      round: 0,
      step: 0,
      rounds: [],
      seriesId,
      lastMoveAt: now,
    };
    const requester = seats[0] as Seat;
    const rematchId = await ctx.db.insert("sessions", {
      ...base,
      status: together ? "playing" : "waiting",
      awaitingSeat: together ? undefined : otherSeat(requester),
      roundState: together ? initRound(base) : undefined,
    });
    await ctx.db.patch(session._id, { rematchId });
    const askedId = otherSeat(requester) === 0 ? session.seat0 : session.seat1;
    if (!together && askedId) {
      const asker = await ctx.db.get(
        requester === 0 ? session.seat0 : (session.seat1 ?? session.seat0)
      );
      await notifyUser(ctx, {
        userId: askedId,
        kind: "rematch",
        sessionId: rematchId,
        body: `${nameOf(asker)} wants a rematch`,
      });
    }
    if (!together) {
      await ctx.scheduler.runAfter(
        CHALLENGE_TTL,
        internal.sessions.expireRematch,
        {
          sessionId: rematchId,
        }
      );
    }
    if (together) {
      await maybeRequestAi(ctx, rematchId);
    }
    return { sessionId: rematchId };
  },
});

export const respondToRematch = mutation({
  args: { sessionId: v.id("sessions"), accept: v.boolean() },
  handler: async (ctx, { sessionId, accept }) => {
    const { session, seats } = await requireSessionPlayer(ctx, sessionId);
    const awaiting = session.awaitingSeat;
    if (
      session.status !== "waiting" ||
      awaiting === undefined ||
      !seats.includes(awaiting)
    ) {
      throw new ConvexError({ code: "NO_REMATCH_PENDING" });
    }
    if (!accept) {
      await ctx.db.patch(session._id, {
        status: "cancelled",
        awaitingSeat: undefined,
      });
      return;
    }
    await ctx.db.patch(session._id, {
      status: "playing",
      awaitingSeat: undefined,
      roundState: initRound(session),
      lastMoveAt: Date.now(),
    });
    await scheduleTurnTimeout(ctx, session, 0);
    await maybeRequestAi(ctx, session._id);
  },
});

export const expireRematch = internalMutation({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const session = await ctx.db.get(sessionId);
    if (session?.status === "waiting" && session.awaitingSeat !== undefined) {
      await ctx.db.patch(sessionId, {
        status: "cancelled",
        awaitingSeat: undefined,
      });
    }
  },
});

/**
 * Async mode: if the player who owes a move hasn't moved in 48 h, they lose.
 * If both owe a move (e.g. picking secrets), the game is called off.
 */
export const timeoutTurn = internalMutation({
  args: { sessionId: v.id("sessions"), round: v.number(), step: v.number() },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (
      !session?.roundState ||
      session.status !== "playing" ||
      session.round !== args.round ||
      session.step !== args.step
    ) {
      return;
    }
    const engine = engineFor(session.gameId);
    const turn = engine.turn(session.roundState);
    const waiting: Seat[] =
      turn === "both" ? engine.waitingOn(session.roundState) : [];
    const onlyWaiting = waiting.length === 1 ? (waiting[0] as Seat) : null;
    const late: Seat | null = turn === 0 || turn === 1 ? turn : onlyWaiting;
    if (late === null) {
      await ctx.db.patch(session._id, {
        status: "cancelled",
        finishedAt: Date.now(),
      });
      return;
    }
    await finishSession(ctx, session, otherSeat(late), "timeout");
  },
});

/**
 * Everything needed to replay a finished game in the browser: the seed,
 * config and move log. The client re-runs the shared engine step by step.
 */
export const replay = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const { session, seats } = await requireSessionPlayer(ctx, sessionId);
    if (session.status !== "finished") {
      throw new ConvexError({ code: "NOT_FINISHED" });
    }
    const [moves, seat0, seat1] = await Promise.all([
      ctx.db
        .query("moves")
        .withIndex("sessionId_round", (q) => q.eq("sessionId", sessionId))
        .collect(),
      ctx.db.get(session.seat0),
      session.seat1 ? ctx.db.get(session.seat1) : null,
    ]);
    return {
      gameId: session.gameId,
      mode: session.mode,
      config: session.config,
      seed: session.seed,
      rounds: session.rounds,
      winner: session.winner ?? null,
      mySeat: isTogether(session) ? 0 : (seats[0] ?? 0),
      players: [
        seat0 ? toPublicProfile(seat0) : null,
        seat1 ? toPublicProfile(seat1) : null,
      ] as const,
      moves: moves.map(({ round, step, seat, payload }) => ({
        round,
        step,
        seat,
        payload,
      })),
    };
  },
});
