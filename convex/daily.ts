import { ConvexError, v } from "convex/values";
import { dailyPromptFor } from "../src/features/daily/prompt";
import { dhakaDay } from "../src/lib/dhaka-time";
import { containsProfanity } from "../src/lib/moderation/profanity";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { notifyUser } from "./lib/notify";
import {
  getViewer,
  requireOnboardedPlayer,
  toPublicProfile,
} from "./lib/viewer";

const MAX_LENGTH = 280;
const JOURNAL_DAYS = 60;

/** Admin-added daily prompts are mixed in with the built-in ones. */
async function promptsFor(ctx: QueryCtx) {
  const rows = await ctx.db
    .query("questions")
    .withIndex("deck", (q) => q.eq("deck", "daily").eq("active", true))
    .take(500);
  // Sorted by creation so every day's pick stays stable as prompts are added.
  const extra = rows.map((row) => row.prompt);
  return (duoId: string, day: string) => dailyPromptFor(duoId, day, extra);
}

async function requireDuoMember(
  ctx: QueryCtx,
  duoId: Id<"duos">,
  userId: Id<"users">
) {
  const duo = await ctx.db.get(duoId);
  if (!duo || (duo.userA !== userId && duo.userB !== userId)) {
    throw new ConvexError({ code: "NOT_IN_DUO" });
  }
  return duo;
}

function partnerOf(duo: Doc<"duos">, userId: Id<"users">) {
  return duo.userA === userId ? duo.userB : duo.userA;
}

async function answersFor(ctx: QueryCtx, duoId: Id<"duos">, day: string) {
  return await ctx.db
    .query("dailyAnswers")
    .withIndex("duo_day", (q) => q.eq("duoId", duoId).eq("day", day))
    .collect();
}

/** Today's prompt; the partner's answer only shows once I've answered too. */
export const today = query({
  args: { duoId: v.id("duos") },
  handler: async (ctx, { duoId }) => {
    const user = await requireOnboardedPlayer(ctx);
    const duo = await requireDuoMember(ctx, duoId, user._id);
    const day = dhakaDay(Date.now());
    const promptFor = await promptsFor(ctx);
    const answers = await answersFor(ctx, duoId, day);
    const mine = answers.find((entry) => entry.userId === user._id) ?? null;
    const theirs = answers.find((entry) => entry.userId !== user._id) ?? null;
    const partner = await ctx.db.get(partnerOf(duo, user._id));
    return {
      day,
      prompt: mine?.prompt ?? theirs?.prompt ?? promptFor(duoId, day),
      partner: partner ? toPublicProfile(partner) : null,
      myAnswer: mine?.text ?? null,
      partnerAnswered: theirs !== null,
      partnerAnswer: mine && theirs ? theirs.text : null,
    };
  },
});

export const answer = mutation({
  args: { duoId: v.id("duos"), text: v.string() },
  handler: async (ctx, { duoId, text }) => {
    const user = await requireOnboardedPlayer(ctx);
    await requireDuoMember(ctx, duoId, user._id);
    const clean = text.trim().replace(/\s+/gu, " ");
    if (clean.length === 0 || clean.length > MAX_LENGTH) {
      throw new ConvexError({
        code: "INVALID_ANSWER",
        message: `Write 1–${MAX_LENGTH} characters`,
      });
    }
    if (containsProfanity(clean)) {
      throw new ConvexError({
        code: "INVALID_ANSWER",
        message: "Please keep it friendly",
      });
    }
    const day = dhakaDay(Date.now());
    const existing = await ctx.db
      .query("dailyAnswers")
      .withIndex("duo_user_day", (q) =>
        q.eq("duoId", duoId).eq("userId", user._id).eq("day", day)
      )
      .unique();
    if (existing) {
      throw new ConvexError({
        code: "ALREADY_ANSWERED",
        message: "You've answered today",
      });
    }
    // Keep the prompt the partner already saw, if they answered first.
    const partnerAnswer = await ctx.db
      .query("dailyAnswers")
      .withIndex("duo_day", (q) => q.eq("duoId", duoId).eq("day", day))
      .first();
    const prompt = partnerAnswer?.prompt ?? (await promptsFor(ctx))(duoId, day);
    await ctx.db.insert("dailyAnswers", {
      duoId,
      day,
      userId: user._id,
      text: clean,
      prompt,
    });
    const duo = await ctx.db.get(duoId);
    if (duo) {
      await notifyUser(ctx, {
        userId: partnerOf(duo, user._id),
        kind: "daily",
        body: `@${user.username} answered today's question`,
        url: `/daily/${duoId}`,
      });
    }
  },
});

/** Past days where both answered, newest first. */
export const journal = query({
  args: { duoId: v.id("duos") },
  handler: async (ctx, { duoId }) => {
    const promptFor = await promptsFor(ctx);
    const user = await requireOnboardedPlayer(ctx);
    await requireDuoMember(ctx, duoId, user._id);
    const rows = await ctx.db
      .query("dailyAnswers")
      .withIndex("duo_day", (q) => q.eq("duoId", duoId))
      .order("desc")
      .take(JOURNAL_DAYS * 2);
    const byDay = new Map<string, Doc<"dailyAnswers">[]>();
    for (const row of rows) {
      byDay.set(row.day, [...(byDay.get(row.day) ?? []), row]);
    }
    return [...byDay.entries()]
      .filter(([, entries]) => entries.length === 2)
      .map(([day, entries]) => ({
        day,
        prompt:
          entries.find((entry) => entry.prompt)?.prompt ??
          promptFor(duoId, day),
        mine: entries.find((entry) => entry.userId === user._id)?.text ?? "",
        theirs: entries.find((entry) => entry.userId !== user._id)?.text ?? "",
      }));
  },
});

/** For Home and /daily: today's status with each duo partner. */
export const overview = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user?.onboardedAt || user.isAnonymous) {
      return [];
    }
    const [asA, asB] = await Promise.all([
      ctx.db
        .query("duos")
        .withIndex("userA", (q) => q.eq("userA", user._id))
        .take(20),
      ctx.db
        .query("duos")
        .withIndex("userB", (q) => q.eq("userB", user._id))
        .take(20),
    ]);
    const day = dhakaDay(Date.now());
    return await Promise.all(
      [...asA, ...asB].map(async (duo) => {
        const [answers, partner] = await Promise.all([
          answersFor(ctx, duo._id, day),
          ctx.db.get(partnerOf(duo, user._id)),
        ]);
        return {
          duoId: duo._id,
          partner: partner ? toPublicProfile(partner) : null,
          answered: answers.some((entry) => entry.userId === user._id),
          partnerAnswered: answers.some((entry) => entry.userId !== user._id),
        };
      })
    );
  },
});
