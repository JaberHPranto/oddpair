import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { audit } from "../lib/audit";
import { requireSuperUser } from "../lib/viewer";

const DAY = 24 * 60 * 60 * 1000;

/** Blocked requests, the moderation queue and new accounts worth a look. */
export const overview = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperUser(ctx);
    const now = Date.now();
    const [events, queue, users] = await Promise.all([
      ctx.db.query("abuseEvents").withIndex("at").order("desc").take(200),
      ctx.db
        .query("moderationQueue")
        .withIndex("status", (q) => q.eq("status", "open"))
        .order("desc")
        .take(100),
      ctx.db.query("users").order("desc").take(500),
    ]);
    const fresh = users.filter(
      (user) => !user.isAnonymous && user._creationTime > now - 7 * DAY
    );
    const signals = await Promise.all(
      fresh.map(async (user) => {
        const [games, reactions, blocked] = await Promise.all([
          ctx.db
            .query("matchResults")
            .withIndex("user", (q) => q.eq("userId", user._id))
            .take(200),
          ctx.db
            .query("reactions")
            .withIndex("user", (q) =>
              q.eq("userId", user._id).gt("at", now - DAY)
            )
            .take(500),
          events.filter((event) => event.userId === user._id).length,
        ]);
        return {
          id: user._id,
          username: user.username ?? null,
          createdAt: user._creationTime,
          games: games.length,
          reactionsToday: reactions.length,
          blocked,
        };
      })
    );
    const names = new Map<string, string>();
    for (const user of users) {
      names.set(user._id, user.username ?? user.guestNickname ?? "?");
    }
    return {
      events: events.map((event) => ({
        id: event._id,
        kind: event.kind,
        user: event.userId ? (names.get(event.userId) ?? "?") : null,
        detail: event.detail ?? null,
        at: event.at,
      })),
      queue: queue.map(({ _id, text, reason, at }) => ({
        id: _id,
        text,
        reason,
        at,
      })),
      signals: signals.sort(
        (a, b) =>
          b.blocked +
          b.reactionsToday / 50 -
          (a.blocked + a.reactionsToday / 50)
      ),
    };
  },
});

export const resolve = mutation({
  args: {
    id: v.id("moderationQueue"),
    verdict: v.union(v.literal("ok"), v.literal("removed")),
  },
  handler: async (ctx, { id, verdict }) => {
    const admin = await requireSuperUser(ctx);
    await ctx.db.patch(id, { status: verdict });
    await audit(ctx, admin._id, "moderation.resolve", id, { verdict });
  },
});
