import { ConvexError } from "convex/values";
import { getGame } from "../../src/features/games/catalog";
import { stepRng } from "../../src/features/games/rng";
import type { AiGameId } from "../../src/lib/ai/config";
import { dhakaMonth } from "../../src/lib/dhaka-time";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { aiAvailability } from "./budget";
import { commitMove } from "./commit";
import { creditCost, getAiConfig } from "./config";
import { readBalance, spendCredits } from "./credits";
import { engineFor } from "./play";

const HOUR = 60 * 60 * 1000;

type Refusal =
  | "budget"
  | "kill-switch"
  | "credits"
  | "rate"
  | "disabled"
  | "host";

function restingDate(until: number | null) {
  if (!until) {
    return "later";
  }
  return new Date(until).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "Asia/Dhaka",
  });
}

async function isGameOn(ctx: QueryCtx, gameId: Doc<"sessions">["gameId"]) {
  const row = await ctx.db
    .query("gameSettings")
    .withIndex("gameId", (q) => q.eq("gameId", gameId))
    .unique();
  return row?.enabled ?? true;
}

/** Why the host can't run an AI step right now, or null if they can. */
export async function aiRefusal(
  ctx: QueryCtx,
  host: Doc<"users"> | null,
  gameId: Doc<"sessions">["gameId"],
  credits: number
): Promise<{ reason: Refusal; note: string } | null> {
  const availability = await aiAvailability(ctx);
  if (!availability.available) {
    return availability.reason === "budget"
      ? {
          reason: "budget",
          note: `The storyteller is resting until ${restingDate(availability.restingUntil)}. No credits were used.`,
        }
      : {
          reason: "kill-switch",
          note: "AI games are paused right now. No credits were used.",
        };
  }
  if (!host || host.isAnonymous || host.role === "suspended") {
    return { reason: "host", note: "AI games need a signed-in host." };
  }
  if (!(await isGameOn(ctx, gameId))) {
    return {
      reason: "disabled",
      note: "This game is resting for now. No credits were used.",
    };
  }
  const config = await getAiConfig(ctx);
  const recent = await ctx.db
    .query("aiCalls")
    .withIndex("payer", (q) =>
      q.eq("payerId", host._id).gt("at", Date.now() - HOUR)
    )
    .take(config.requestsPerHour);
  if (recent.length >= config.requestsPerHour) {
    return {
      reason: "rate",
      note: "That's a lot of stories for one hour! Try again a bit later.",
    };
  }
  const balance = await readBalance(ctx, host._id);
  if (balance.monthlyLeft + balance.bonus < credits) {
    return {
      reason: "credits",
      note: `@${host.username} is out of AI credits, so the story ends here.`,
    };
  }
  return null;
}

/** Checked when an AI game is created, so a host never starts one they can't pay for. */
export async function assertCanStartAi(
  ctx: QueryCtx,
  host: Doc<"users">,
  gameId: AiGameId
) {
  const refusal = await aiRefusal(
    ctx,
    host,
    gameId,
    await creditCost(ctx, gameId, "start")
  );
  if (refusal) {
    throw new ConvexError({
      code:
        refusal.reason === "credits" ? "NOT_ENOUGH_CREDITS" : "AI_UNAVAILABLE",
      message: refusal.note,
    });
  }
}

async function applyServerMove(
  ctx: MutationCtx,
  session: Doc<"sessions">,
  payload: Record<string, unknown>
) {
  const engine = engineFor(session.gameId);
  const parsed = engine.parseMove(payload);
  const result = parsed
    ? engine.applyMove(
        session.roundState,
        parsed,
        0,
        stepRng(session.seed, session.round, session.step + 1)
      )
    : null;
  if (!result?.ok) {
    return;
  }
  await commitMove(ctx, session, {
    seat: 0,
    userId: session.seat0,
    payload,
    state: result.state,
  });
}

/**
 * If an AI game is waiting for the storyteller, charge the host and start a
 * generation. Refusals (budget, credits…) end the story politely without
 * charging anyone. The other player is never charged.
 */
export async function maybeRequestAi(
  ctx: MutationCtx,
  sessionId: Id<"sessions">
) {
  const session = await ctx.db.get(sessionId);
  if (
    session?.status !== "playing" ||
    session.aiCallId ||
    !getGame(session.gameId).usesAi
  ) {
    return;
  }
  const state = session.roundState as
    | { phase?: string; parts?: unknown[] }
    | undefined;
  if (state?.phase !== "waiting-ai") {
    return;
  }
  const gameId = session.gameId as AiGameId;
  const purpose = (state.parts?.length ?? 0) === 0 ? "start" : "turn";
  const credits = await creditCost(ctx, gameId, purpose);
  const host = await ctx.db.get(session.seat0);
  const refusal = await aiRefusal(ctx, host, session.gameId, credits);
  if (refusal || !host) {
    await applyServerMove(ctx, session, {
      type: "ai-unavailable",
      note: refusal?.note ?? "",
    });
    return;
  }
  const now = Date.now();
  const aiCallId = await ctx.db.insert("aiCalls", {
    sessionId,
    gameId: session.gameId,
    payerId: host._id,
    purpose,
    credits,
    status: "pending",
    month: dhakaMonth(now),
    at: now,
  });
  await spendCredits(ctx, host._id, credits, aiCallId);
  await ctx.db.insert("aiStreams", {
    aiCallId,
    sessionId,
    text: "",
    done: false,
  });
  await ctx.db.patch(sessionId, { aiCallId });
  await ctx.scheduler.runAfter(0, internal.ai.run, { aiCallId });
}

export { applyServerMove };
