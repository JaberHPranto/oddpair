import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { deleteUserData } from "../lib/accounts";
import { audit } from "../lib/audit";
import { readBalance } from "../lib/credits";
import { syncRankVisibility } from "../lib/results";
import { requireSuperUser } from "../lib/viewer";

const LEADING_AT = /^@/u;

/** Search players by username or email (prefix, case-insensitive). */
export const search = query({
  args: { text: v.string() },
  handler: async (ctx, { text }) => {
    await requireSuperUser(ctx);
    const needle = text.trim().toLowerCase().replace(LEADING_AT, "");
    const users = await ctx.db.query("users").order("desc").take(5000);
    return users
      .filter((user) => !user.isAnonymous)
      .filter(
        (user) =>
          !needle ||
          user.usernameLower?.includes(needle) ||
          user.email?.toLowerCase().includes(needle)
      )
      .slice(0, 50)
      .map((user) => ({
        id: user._id,
        username: user.username ?? null,
        email: user.email ?? null,
        role: user.role ?? "user",
        createdAt: user._creationTime,
        avatarCharacter: user.avatarCharacter ?? null,
      }));
  },
});

/** One player's account, duos, recent games and credits. */
export const detail = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    await requireSuperUser(ctx);
    const user = await ctx.db.get(userId);
    if (!user) {
      return null;
    }
    const [asA, asB, results, sessions, ledger, balance] = await Promise.all([
      ctx.db
        .query("duos")
        .withIndex("userA", (q) => q.eq("userA", userId))
        .take(50),
      ctx.db
        .query("duos")
        .withIndex("userB", (q) => q.eq("userB", userId))
        .take(50),
      ctx.db
        .query("matchResults")
        .withIndex("user", (q) => q.eq("userId", userId))
        .order("desc")
        .take(20),
      ctx.db
        .query("authSessions")
        .withIndex("userId", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("creditLedger")
        .withIndex("user", (q) => q.eq("userId", userId))
        .order("desc")
        .take(50),
      readBalance(ctx, userId),
    ]);
    const partners = await Promise.all(
      [...asA, ...asB].map(async (duo) => {
        const partner = await ctx.db.get(
          duo.userA === userId ? duo.userB : duo.userA
        );
        return {
          duoId: duo._id,
          partner: partner?.username ?? "(deleted)",
          lastPlayedAt: duo.lastPlayedAt,
        };
      })
    );
    return {
      id: user._id,
      username: user.username ?? null,
      email: user.email ?? null,
      role: user.role ?? "user",
      createdAt: user._creationTime,
      settings: user.settings ?? null,
      duos: partners,
      results: results.map(({ gameId, result, counted, at }) => ({
        gameId,
        result,
        counted,
        at,
      })),
      activeSessions: sessions.length,
      balance,
      ledger: ledger.map(({ _id, kind, fromMonthly, fromBonus, note, at }) => ({
        id: _id,
        kind,
        fromMonthly,
        fromBonus,
        note,
        at,
      })),
    };
  },
});

export const setSuspended = mutation({
  args: { userId: v.id("users"), suspended: v.boolean() },
  handler: async (ctx, { userId, suspended }) => {
    const admin = await requireSuperUser(ctx);
    const user = await ctx.db.get(userId);
    if (!user || user.role === "superuser") {
      throw new ConvexError({ code: "CANNOT_CHANGE" });
    }
    await ctx.db.patch(userId, { role: suspended ? "suspended" : "user" });
    await syncRankVisibility(ctx, userId);
    if (suspended) {
      await revoke(ctx, userId);
    }
    await audit(
      ctx,
      admin._id,
      suspended ? "user.suspend" : "user.unsuspend",
      userId
    );
  },
});

async function revoke(
  ctx: Parameters<typeof deleteUserData>[0],
  userId: Parameters<typeof deleteUserData>[1]
) {
  const sessions = await ctx.db
    .query("authSessions")
    .withIndex("userId", (q) => q.eq("userId", userId))
    .collect();
  const tokens = (
    await Promise.all(
      sessions.map((session) =>
        ctx.db
          .query("authRefreshTokens")
          .withIndex("sessionId", (q) => q.eq("sessionId", session._id))
          .collect()
      )
    )
  ).flat();
  await Promise.all(
    [...tokens, ...sessions].map((row) => ctx.db.delete(row._id))
  );
  return sessions.length;
}

/** Signs the player out everywhere. */
export const revokeSessions = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const admin = await requireSuperUser(ctx);
    const count = await revoke(ctx, userId);
    await audit(ctx, admin._id, "user.revokeSessions", userId, { count });
    return count;
  },
});

export const deleteUser = mutation({
  args: { userId: v.id("users"), confirm: v.literal("DELETE") },
  handler: async (ctx, { userId }) => {
    const admin = await requireSuperUser(ctx);
    const user = await ctx.db.get(userId);
    if (!user || user._id === admin._id) {
      throw new ConvexError({ code: "CANNOT_DELETE" });
    }
    await audit(ctx, admin._id, "user.delete", userId, {
      username: user.username ?? null,
    });
    await deleteUserData(ctx, userId);
  },
});
