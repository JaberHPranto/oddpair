import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { query } from "./_generated/server";
import { ONLINE_WINDOW } from "./lib/play";
import {
  getViewer,
  requireSessionPlayerOrNull,
  toPublicProfile,
} from "./lib/viewer";

async function presenceOf(ctx: QueryCtx, userId: Id<"users">) {
  return await ctx.db
    .query("presence")
    .withIndex("userId", (q) => q.eq("userId", userId))
    .unique();
}

function describeDuo(duo: Doc<"duos">, me: Id<"users">) {
  const iAmA = duo.userA === me;
  return {
    id: duo._id,
    partnerId: iAmA ? duo.userB : duo.userA,
    myWins: iAmA ? duo.winsA : duo.winsB,
    theirWins: iAmA ? duo.winsB : duo.winsA,
    draws: duo.draws,
    lastPlayedAt: duo.lastPlayedAt,
  };
}

/** My duos, most recent first, with online status for "Play with". */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user || user.isAnonymous) {
      return [];
    }
    const [asA, asB] = await Promise.all([
      ctx.db
        .query("duos")
        .withIndex("userA", (q) => q.eq("userA", user._id))
        .order("desc")
        .take(50),
      ctx.db
        .query("duos")
        .withIndex("userB", (q) => q.eq("userB", user._id))
        .order("desc")
        .take(50),
    ]);
    const duos = [...asA, ...asB]
      .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt)
      .map((duo) => describeDuo(duo, user._id));
    const now = Date.now();
    return await Promise.all(
      duos.map(async (duo) => {
        const [partner, presence] = await Promise.all([
          ctx.db.get(duo.partnerId),
          presenceOf(ctx, duo.partnerId),
        ]);
        return {
          ...duo,
          partner: partner ? toPublicProfile(partner) : null,
          online: Boolean(presence && now - presence.lastSeen < ONLINE_WINDOW),
          lastSeen: presence?.lastSeen ?? null,
        };
      })
    );
  },
});

/** Opponent presence inside a game (online, typing). */
export const opponentPresence = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, { sessionId }) => {
    const found = await requireSessionPlayerOrNull(ctx, sessionId);
    if (!found) {
      return null;
    }
    const { session, userId } = found;
    const opponentId = session.seat0 === userId ? session.seat1 : session.seat0;
    if (!opponentId || opponentId === userId) {
      return null;
    }
    const presence = await presenceOf(ctx, opponentId);
    const online = Boolean(
      presence && Date.now() - presence.lastSeen < ONLINE_WINDOW
    );
    return {
      online,
      inGame: online && presence?.sessionId === sessionId,
      typing: online && presence?.sessionId === sessionId && presence.typing,
    };
  },
});
