import { v } from "convex/values";
import { getGame } from "../src/features/games/catalog";
import { hashSeed } from "../src/features/games/rng";
import type { StorySparkState } from "../src/features/games/story-spark/engine";
import { estimateCostUsd } from "../src/lib/ai/config";
import { checkAiOutput } from "../src/lib/ai/moderation";
import { streamChat } from "../src/lib/ai/openrouter";
import { parseStory, sceneSoFar, storyMessages } from "../src/lib/ai/story";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import {
  internalAction,
  internalMutation,
  internalQuery,
  query,
} from "./_generated/server";
import { applyServerMove } from "./lib/ai-flow";
import { recordSpend } from "./lib/budget";
import { getAiConfig } from "./lib/config";
import { refundCredits } from "./lib/credits";
import { requireSessionPlayerOrNull } from "./lib/viewer";

const STREAM_EVERY_MS = 250;
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
const CACHE_BUCKETS = 6;
const FOX = "{FOX}";
const BUN = "{BUN}";

function heroName(user: Doc<"users"> | null, fallback: string) {
  if (!user) {
    return fallback;
  }
  return (user.isAnonymous ? user.guestNickname : user.username) ?? fallback;
}

type RunContext = {
  messages: ReturnType<typeof storyMessages>;
  models: string[];
  maxTokens: number;
  finale: boolean;
  heroes: [string, string];
  cacheKey: string | null;
  cached: string | null;
} | null;

/** Everything the action needs, read in one transaction. */
export const runContext = internalQuery({
  args: { aiCallId: v.id("aiCalls") },
  handler: async (ctx, { aiCallId }): Promise<RunContext> => {
    const call = await ctx.db.get(aiCallId);
    const session = call ? await ctx.db.get(call.sessionId) : null;
    if (!(call && session) || call.status !== "pending") {
      return null;
    }
    const state = session.roundState as StorySparkState;
    const [fox, bun] = await Promise.all([
      ctx.db.get(session.seat0),
      session.seat1 ? ctx.db.get(session.seat1) : null,
    ]);
    const heroes: [string, string] = [
      heroName(fox, "Fox"),
      heroName(session.mode === "together" ? null : bun, "Bun"),
    ];
    const opening = state.parts.length === 0;
    // Openings use placeholder names so they can be cached and reused safely.
    const promptHeroes: [string, string] = opening ? [FOX, BUN] : heroes;
    const config = await getAiConfig(ctx);
    const cacheKey = opening
      ? `story-spark:start:${state.config.genre}:${hashSeed(session.seed) % CACHE_BUCKETS}`
      : null;
    const cachedRow = cacheKey
      ? await ctx.db
          .query("aiCache")
          .withIndex("key", (q) => q.eq("key", cacheKey))
          .unique()
      : null;
    const fresh =
      cachedRow && Date.now() - cachedRow.at < CACHE_TTL
        ? cachedRow.output
        : null;
    return {
      messages: storyMessages({
        genre: state.config.genre,
        heroes: promptHeroes,
        history: state.parts.map((part) =>
          part.kind === "story"
            ? { kind: "story", text: part.text }
            : { kind: "pick", text: part.text, by: heroes[part.seat] }
        ),
        finale: state.finale,
        turnsLeft: state.config.turns - state.picks,
      }),
      models: config.models,
      maxTokens: config.maxOutputTokens,
      finale: state.finale,
      heroes,
      cacheKey,
      cached: fresh,
    };
  },
});

function withNames(text: string, heroes: [string, string]) {
  return text.replaceAll(FOX, heroes[0]).replaceAll(BUN, heroes[1]);
}

/** Calls OpenRouter and streams the scene into `aiStreams`. Clients can't call this. */
export const run = internalAction({
  args: { aiCallId: v.id("aiCalls") },
  handler: async (ctx, { aiCallId }) => {
    const context = await ctx.runQuery(internal.ai.runContext, { aiCallId });
    if (!context) {
      return;
    }
    if (context.cached) {
      await ctx.runMutation(internal.ai.settle, {
        aiCallId,
        ok: true,
        raw: context.cached,
        heroes: context.heroes,
        cached: true,
      });
      return;
    }
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      await ctx.runMutation(internal.ai.settle, {
        aiCallId,
        ok: false,
        error: "OPENROUTER_API_KEY is not set",
        heroes: context.heroes,
      });
      return;
    }
    let lastPush = 0;
    try {
      const result = await streamChat({
        apiKey,
        models: context.models,
        messages: context.messages,
        maxTokens: context.maxTokens,
        siteUrl: process.env.SITE_URL,
        onDelta: async (text) => {
          const now = Date.now();
          if (now - lastPush >= STREAM_EVERY_MS) {
            lastPush = now;
            await ctx.runMutation(internal.ai.appendStream, {
              aiCallId,
              text: withNames(sceneSoFar(text), context.heroes),
            });
          }
        },
      });
      await ctx.runMutation(internal.ai.settle, {
        aiCallId,
        ok: true,
        raw: result.text,
        heroes: context.heroes,
        model: result.model,
        promptTokens: result.usage?.promptTokens,
        completionTokens: result.usage?.completionTokens,
        costUsd: result.usage?.costUsd ?? undefined,
        cacheKey: context.cacheKey ?? undefined,
      });
    } catch (error) {
      await ctx.runMutation(internal.ai.settle, {
        aiCallId,
        ok: false,
        error: error instanceof Error ? error.message.slice(0, 300) : "unknown",
        heroes: context.heroes,
      });
    }
  },
});

export const appendStream = internalMutation({
  args: { aiCallId: v.id("aiCalls"), text: v.string() },
  handler: async (ctx, { aiCallId, text }) => {
    const row = await ctx.db
      .query("aiStreams")
      .withIndex("aiCall", (q) => q.eq("aiCallId", aiCallId))
      .unique();
    if (row && !row.done) {
      await ctx.db.patch(row._id, { text });
    }
  },
});

function usageOf(
  args: {
    promptTokens?: number;
    completionTokens?: number;
    costUsd?: number;
    cached?: boolean;
  },
  model: string
) {
  const promptTokens = args.promptTokens ?? 0;
  const completionTokens = args.completionTokens ?? 0;
  if (args.cached) {
    return { promptTokens, completionTokens, costUsd: 0 };
  }
  const costUsd =
    args.costUsd ?? estimateCostUsd(model, promptTokens, completionTokens);
  return { promptTokens, completionTokens, costUsd };
}

type Verdict = ReturnType<typeof checkAiOutput> | null;

function statusFor(
  parsed: boolean,
  verdict: Verdict,
  cached: boolean
): Doc<"aiCalls">["status"] {
  if (!parsed) {
    return "failed";
  }
  if (verdict && !verdict.ok) {
    return "flagged";
  }
  return cached ? "cached" : "done";
}

function errorFor(ok: boolean, parsed: boolean, error: string | undefined) {
  if (!ok) {
    return error;
  }
  return parsed ? undefined : "Output didn't follow the format";
}

/** Final stream text, the review queue for flagged output, and the opening cache. */
async function keepArtifacts(
  ctx: MutationCtx,
  call: Doc<"aiCalls">,
  status: Doc<"aiCalls">["status"],
  info: { raw?: string; scene?: string; verdict: Verdict; cacheKey?: string }
) {
  const stream = await ctx.db
    .query("aiStreams")
    .withIndex("aiCall", (q) => q.eq("aiCallId", call._id))
    .unique();
  if (stream) {
    const shown =
      status === "done" || status === "cached" ? (info.scene ?? "") : "";
    await ctx.db.patch(stream._id, { done: true, text: shown });
  }
  if (status === "flagged" && info.raw) {
    await ctx.db.insert("moderationQueue", {
      aiCallId: call._id,
      sessionId: call.sessionId,
      text: info.raw.slice(0, 2000),
      reason:
        info.verdict && !info.verdict.ok ? info.verdict.reason : "flagged",
      status: "open",
      at: Date.now(),
    });
  }
  if (status === "done" && info.cacheKey && info.raw) {
    const key = info.cacheKey;
    const existing = await ctx.db
      .query("aiCache")
      .withIndex("key", (q) => q.eq("key", key))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { output: info.raw, at: Date.now() });
    } else {
      await ctx.db.insert("aiCache", { key, output: info.raw, at: Date.now() });
    }
  }
}

/**
 * Finishes an AI call: records tokens and cost, checks the output, applies
 * it to the game, or refunds the host's credits on failure or moderation.
 */
export const settle = internalMutation({
  args: {
    aiCallId: v.id("aiCalls"),
    ok: v.boolean(),
    heroes: v.array(v.string()),
    raw: v.optional(v.string()),
    error: v.optional(v.string()),
    model: v.optional(v.string()),
    promptTokens: v.optional(v.number()),
    completionTokens: v.optional(v.number()),
    costUsd: v.optional(v.number()),
    cached: v.optional(v.boolean()),
    cacheKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const call = await ctx.db.get(args.aiCallId);
    if (call?.status !== "pending") {
      return;
    }
    const session = await ctx.db.get(call.sessionId);
    const model = args.model ?? (await getAiConfig(ctx)).models[0] ?? "unknown";
    const { promptTokens, completionTokens, costUsd } = usageOf(args, model);
    if (costUsd > 0) {
      await recordSpend(ctx, costUsd);
    }
    const heroes: [string, string] = [
      args.heroes[0] ?? "Fox",
      args.heroes[1] ?? "Bun",
    ];
    const state = session?.roundState as StorySparkState | undefined;
    const parsed =
      args.ok && args.raw
        ? parseStory(withNames(args.raw, heroes), state?.finale ?? false)
        : null;
    const verdict = parsed
      ? checkAiOutput(`${parsed.scene} ${parsed.choices.join(" ")}`)
      : null;
    const status = statusFor(Boolean(parsed), verdict, args.cached === true);

    await ctx.db.patch(call._id, {
      status,
      model,
      promptTokens,
      completionTokens,
      costUsd,
      error: errorFor(args.ok, Boolean(parsed), args.error),
    });
    await keepArtifacts(ctx, call, status, {
      raw: args.raw,
      scene: parsed?.scene,
      verdict,
      cacheKey: args.cacheKey,
    });

    const live = session?.status === "playing" && session.aiCallId === call._id;
    const usable = parsed && (status === "done" || status === "cached");
    if (!(usable && live)) {
      await refundCredits(ctx, call._id);
    }
    if (!(session && live)) {
      return;
    }
    await ctx.db.patch(session._id, { aiCallId: undefined });
    const fresh = { ...session, aiCallId: undefined };
    await applyServerMove(
      ctx,
      fresh,
      usable
        ? { type: "ai", text: parsed.scene, choices: parsed.choices }
        : { type: "ai-error" }
    );
  },
});

/** The scene being written right now, for both phones to watch. */
export const stream = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const found = await requireSessionPlayerOrNull(ctx, sessionId);
    if (!found?.session.aiCallId) {
      return null;
    }
    const aiCallId = found.session.aiCallId as Id<"aiCalls">;
    const row = await ctx.db
      .query("aiStreams")
      .withIndex("aiCall", (q) => q.eq("aiCallId", aiCallId))
      .unique();
    return row
      ? {
          text: row.text,
          done: row.done,
          game: getGame(found.session.gameId).name,
        }
      : null;
  },
});
