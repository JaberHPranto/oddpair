import { ConvexError, v } from "convex/values";
import { getGame } from "../src/features/games/catalog";
import { containsProfanity } from "../src/lib/moderation/profanity";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { requireSessionPlayer, roundWins } from "./lib/play";
import { requireSessionPlayerOrNull } from "./lib/viewer";

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

function publicName(user: Doc<"users"> | null, fallback: string) {
  if (!user) {
    return fallback;
  }
  return (user.isAnonymous ? user.guestNickname : user.username) ?? fallback;
}

function randomId() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (byte) =>
    ALPHABET.charAt(byte % ALPHABET.length)
  ).join("");
}

/**
 * Makes a public result page for a finished game. Only usernames, nicknames
 * and characters appear; nothing private. Opt-in per game.
 */
export const create = mutation({
  args: { sessionId: v.id("sessions"), lines: v.array(v.string()) },
  handler: async (ctx, args) => {
    const { user, session } = await requireSessionPlayer(ctx, args.sessionId);
    if (session.status !== "finished") {
      throw new ConvexError({ code: "NOT_FINISHED" });
    }
    const existing = await ctx.db
      .query("shares")
      .withIndex("session", (q) => q.eq("sessionId", session._id))
      .first();
    if (existing) {
      return existing.publicId;
    }
    const together = session.mode === "together";
    const [first, second] = await Promise.all([
      ctx.db.get(session.seat0),
      session.seat1 && !together ? ctx.db.get(session.seat1) : null,
    ]);
    const names = [
      publicName(first, "Player 1"),
      together ? "Player 2" : publicName(second, "Player 2"),
    ];
    const characters = [
      first?.avatarCharacter ?? "fox",
      second?.avatarCharacter ?? "bun",
    ];
    const wins = roundWins(session.rounds);
    const score =
      session.bestOf > 1
        ? `${Math.max(...wins)}–${Math.min(...wins)}`
        : undefined;
    const game = getGame(session.gameId);
    let title = `${names[0]} and ${names[1]} played ${game.name}`;
    if (game.competitive && (session.winner === 0 || session.winner === 1)) {
      const winner = names[session.winner];
      const loser = names[session.winner === 0 ? 1 : 0];
      title = `${winner} beat ${loser}${score ? ` ${score}` : ""}`;
    } else if (game.competitive && session.winner === null) {
      title = `${names[0]} and ${names[1]} drew`;
    }
    const lines = args.lines
      .map((line) => line.trim().slice(0, 160))
      .filter((line) => line && !containsProfanity(line))
      .slice(0, 3);
    const publicId = randomId();
    await ctx.db.insert("shares", {
      publicId,
      sessionId: session._id,
      createdBy: user._id,
      gameId: session.gameId,
      title,
      names,
      characters,
      score,
      lines,
      at: Date.now(),
    });
    return publicId;
  },
});

/** Stops sharing: the page and its preview go away. Either player can do it. */
export const remove = mutation({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    await requireSessionPlayer(ctx, sessionId);
    const rows = await ctx.db
      .query("shares")
      .withIndex("session", (q) => q.eq("sessionId", sessionId))
      .collect();
    await Promise.all(rows.map((row) => ctx.db.delete(row._id)));
  },
});

export const forSession = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    if (!(await requireSessionPlayerOrNull(ctx, sessionId))) {
      return null;
    }
    const row = await ctx.db
      .query("shares")
      .withIndex("session", (q) => q.eq("sessionId", sessionId))
      .first();
    return row ? { publicId: row.publicId } : null;
  },
});

/** Public: what a share page and its preview show. */
export const get = query({
  args: { publicId: v.string() },
  handler: async (ctx, { publicId }) => {
    const row = await ctx.db
      .query("shares")
      .withIndex("publicId", (q) => q.eq("publicId", publicId))
      .unique();
    if (!row) {
      return null;
    }
    return {
      gameId: row.gameId,
      title: row.title,
      names: row.names,
      characters: row.characters,
      score: row.score ?? null,
      lines: row.lines,
      at: row.at,
    };
  },
});
