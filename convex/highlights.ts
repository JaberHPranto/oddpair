import { ConvexError, v } from "convex/values";
import { getGame } from "../src/features/games/catalog";
import { dhakaDay } from "../src/lib/dhaka-time";
import { containsProfanity } from "../src/lib/moderation/profanity";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { dropIfOrphaned, onThisDayLabel } from "./lib/memories";
import { requireSessionPlayer } from "./lib/play";
import {
  getViewer,
  requireOnboardedPlayer,
  requireSessionPlayerOrNull,
} from "./lib/viewer";

const MAX_LINES = 4;
const MAX_LINE = 140;
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
const PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function displayName(user: Doc<"users"> | null) {
  if (!user) {
    return "Someone";
  }
  return user.isAnonymous
    ? (user.guestNickname ?? "Guest")
    : `@${user.username}`;
}

/** "Save this moment" on a result screen. One highlight per game, shared by both players. */
export const save = mutation({
  args: { sessionId: v.id("sessions"), lines: v.array(v.string()) },
  handler: async (ctx, args) => {
    const { user, session } = await requireSessionPlayer(ctx, args.sessionId);
    if (user.isAnonymous || !user.onboardedAt) {
      throw new ConvexError({ code: "GUEST_NOT_ALLOWED" });
    }
    if (session.status !== "finished") {
      throw new ConvexError({ code: "NOT_FINISHED" });
    }
    const existing = await ctx.db
      .query("highlights")
      .withIndex("session", (q) => q.eq("sessionId", session._id))
      .unique();
    if (existing) {
      return existing._id;
    }
    const lines = args.lines
      .map((line) => line.trim().slice(0, MAX_LINE))
      .filter((line) => line && !containsProfanity(line))
      .slice(0, MAX_LINES);
    const [seat0, seat1] = await Promise.all([
      ctx.db.get(session.seat0),
      session.seat1 ? ctx.db.get(session.seat1) : null,
    ]);
    const names = [displayName(seat0), displayName(seat1)] as const;
    const game = getGame(session.gameId).name;
    let title = `${game}: a draw`;
    if (session.winner === 0 || session.winner === 1) {
      title = `${game}: ${names[session.winner]} won`;
    }
    const players = [
      ...new Set(
        [session.seat0, session.seat1].filter((id): id is Id<"users"> =>
          Boolean(id)
        )
      ),
    ];
    // Guests never get a membership row; registered players keep it forever.
    const members = [seat0, seat1].filter((member): member is Doc<"users"> =>
      Boolean(member && !member.isAnonymous)
    );
    const now = Date.now();
    const highlightId = await ctx.db.insert("highlights", {
      sessionId: session._id,
      gameId: session.gameId,
      players,
      savedBy: user._id,
      title,
      lines,
      at: now,
    });
    await Promise.all(
      [...new Set(members.map((member) => member._id))].map((userId) =>
        ctx.db.insert("highlightMembers", { highlightId, userId, at: now })
      )
    );
    return highlightId;
  },
});

async function list(
  ctx: QueryCtx,
  userId: Id<"users">,
  partnerId?: Id<"users">
) {
  const members = await ctx.db
    .query("highlightMembers")
    .withIndex("user", (q) => q.eq("userId", userId))
    .order("desc")
    .take(100);
  const rows = await Promise.all(
    members.map((member) => ctx.db.get(member.highlightId))
  );
  const kept = rows
    .filter((row): row is Doc<"highlights"> => Boolean(row))
    .filter((row) => !partnerId || row.players.includes(partnerId));
  return await Promise.all(
    kept.map(async (row) => ({
      id: row._id,
      sessionId: row.sessionId,
      gameId: row.gameId,
      title: row.title,
      lines: row.lines,
      at: row.at,
      photoUrl: row.photo ? await ctx.storage.getUrl(row.photo) : null,
    }))
  );
}

/** The highlight, if the caller still has it in their list. */
async function requireMember(ctx: MutationCtx, highlightId: Id<"highlights">) {
  const user = await requireOnboardedPlayer(ctx);
  const [highlight, member] = await Promise.all([
    ctx.db.get(highlightId),
    ctx.db
      .query("highlightMembers")
      .withIndex("highlight", (q) => q.eq("highlightId", highlightId))
      .filter((q) => q.eq(q.field("userId"), user._id))
      .first(),
  ]);
  if (!(highlight && member)) {
    throw new ConvexError({ code: "NOT_FOUND" });
  }
  return { user, highlight };
}

/** Upload URL for a highlight photo (members only). */
export const photoUploadUrl = mutation({
  args: { highlightId: v.id("highlights") },
  handler: async (ctx, { highlightId }) => {
    await requireMember(ctx, highlightId);
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Attaches an uploaded photo. The browser shrinks and re-encodes it first
 * (which also drops location data); the server still checks type and size.
 */
export const attachPhoto = mutation({
  args: { highlightId: v.id("highlights"), storageId: v.id("_storage") },
  handler: async (ctx, { highlightId, storageId }) => {
    const { user, highlight } = await requireMember(ctx, highlightId);
    const file = await ctx.db.system.get(storageId);
    if (
      !file ||
      file.size > MAX_PHOTO_BYTES ||
      !PHOTO_TYPES.has(file.contentType ?? "")
    ) {
      await ctx.storage.delete(storageId);
      throw new ConvexError({ code: "BAD_PHOTO" });
    }
    if (highlight.photo) {
      await ctx.storage.delete(highlight.photo);
    }
    await ctx.db.patch(highlightId, { photo: storageId, photoBy: user._id });
  },
});

export const removePhoto = mutation({
  args: { highlightId: v.id("highlights") },
  handler: async (ctx, { highlightId }) => {
    const { highlight } = await requireMember(ctx, highlightId);
    if (highlight.photo) {
      await ctx.storage.delete(highlight.photo);
      await ctx.db.patch(highlightId, { photo: undefined, photoBy: undefined });
    }
  },
});

/** Highlights and daily answers from this date in earlier months or years. */
export const onThisDay = query({
  args: { partnerId: v.optional(v.id("users")) },
  handler: async (ctx, { partnerId }) => {
    const user = await getViewer(ctx);
    if (!user || user.isAnonymous) {
      return [];
    }
    const today = dhakaDay(Date.now());
    const [saved, answers] = await Promise.all([
      list(ctx, user._id, partnerId),
      ctx.db
        .query("dailyAnswers")
        .withIndex("user", (q) => q.eq("userId", user._id))
        .take(400),
    ]);
    const memories = saved.flatMap((item) => {
      const label = onThisDayLabel(dhakaDay(item.at), today);
      return label
        ? [{ kind: "highlight" as const, label, key: item.id, ...item }]
        : [];
    });
    const journal = answers.flatMap((answer) => {
      const label = onThisDayLabel(answer.day, today);
      return label && answer.prompt
        ? [
            {
              kind: "daily" as const,
              label,
              key: answer._id,
              title: answer.prompt,
              lines: [answer.text],
              at: answer._creationTime,
              photoUrl: null,
            },
          ]
        : [];
    });
    return [...memories, ...journal].slice(0, 6);
  },
});

export const mine = query({
  args: { partnerId: v.optional(v.id("users")) },
  handler: async (ctx, { partnerId }) => {
    const user = await getViewer(ctx);
    if (!user || user.isAnonymous) {
      return [];
    }
    return await list(ctx, user._id, partnerId);
  },
});

/** Whether this game was saved already (for the result screen button). */
export const forSession = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    if (!(await requireSessionPlayerOrNull(ctx, sessionId))) {
      return null;
    }
    const row = await ctx.db
      .query("highlights")
      .withIndex("session", (q) => q.eq("sessionId", sessionId))
      .unique();
    return row ? { id: row._id } : null;
  },
});

/** Removes a highlight from my list (the other player keeps theirs). */
export const remove = mutation({
  args: { highlightId: v.id("highlights") },
  handler: async (ctx, { highlightId }) => {
    const user = await requireOnboardedPlayer(ctx);
    const members = await ctx.db
      .query("highlightMembers")
      .withIndex("highlight", (q) => q.eq("highlightId", highlightId))
      .collect();
    const own = members.find((member) => member.userId === user._id);
    if (own) {
      await ctx.db.delete(own._id);
      await dropIfOrphaned(ctx, highlightId);
    }
  },
});
