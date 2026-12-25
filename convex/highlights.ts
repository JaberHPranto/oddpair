import { ConvexError, v } from "convex/values";
import { getGame } from "../src/features/games/catalog";
import { containsProfanity } from "../src/lib/moderation/profanity";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireSessionPlayer } from "./lib/play";
import {
  getViewer,
  requireOnboardedPlayer,
  requireSessionPlayerOrNull,
} from "./lib/viewer";

const MAX_LINES = 4;
const MAX_LINE = 140;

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
  return rows
    .filter((row): row is Doc<"highlights"> => Boolean(row))
    .filter((row) => !partnerId || row.players.includes(partnerId))
    .map((row) => ({
      id: row._id,
      sessionId: row.sessionId,
      gameId: row.gameId,
      title: row.title,
      lines: row.lines,
      at: row.at,
    }));
}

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
    }
  },
});
