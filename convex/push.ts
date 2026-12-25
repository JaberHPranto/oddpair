"use node";

import { v } from "convex/values";
import webpush from "web-push";
import { isQuiet } from "../src/lib/quiet-hours";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";

interface PushTarget {
  settings: {
    notifications?: boolean;
    quietStart?: number;
    quietEnd?: number;
    timeZone?: string;
  } | null;
  subscriptions: { endpoint: string; keys: { p256dh: string; auth: string } }[];
  watching: boolean;
}

const TITLES = {
  turn: "Your turn!",
  joined: "They joined your game",
  challenge: "New challenge",
  rematch: "Rematch?",
  daily: "Daily question",
  reaction: "Reaction",
  announcement: "OddPair",
} as const;

/**
 * Sends a Web Push to every browser the user subscribed, unless they turned
 * notifications off, it's their quiet hours, or they're already looking at
 * the game. Needs VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and SITE_URL in Convex.
 */
export const notify = internalAction({
  args: {
    userId: v.id("users"),
    kind: v.union(
      ...Object.keys(TITLES).map((kind) =>
        v.literal(kind as keyof typeof TITLES)
      )
    ),
    body: v.string(),
    sessionId: v.optional(v.id("sessions")),
    url: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ sent: number; reason: string }> => {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    if (!(publicKey && privateKey)) {
      return { sent: 0, reason: "not-configured" };
    }
    const target: PushTarget | null = await ctx.runQuery(
      internal.subscriptions.target,
      {
        userId: args.userId,
        sessionId: args.sessionId,
      }
    );
    if (!target || target.subscriptions.length === 0 || target.watching) {
      return { sent: 0, reason: "skipped" };
    }
    const { settings } = target;
    if (settings?.notifications === false) {
      return { sent: 0, reason: "off" };
    }
    if (
      isQuiet(
        settings?.quietStart,
        settings?.quietEnd,
        settings?.timeZone,
        Date.now()
      )
    ) {
      return { sent: 0, reason: "quiet" };
    }
    webpush.setVapidDetails("mailto:hello@oddpair.app", publicKey, privateKey);
    const url =
      args.url ?? (args.sessionId ? `/game/${args.sessionId}` : "/play");
    const payload = JSON.stringify({
      title: TITLES[args.kind],
      body: args.body,
      url,
      tag: args.sessionId ?? args.kind,
    });
    const results = await Promise.allSettled(
      target.subscriptions.map((subscription) =>
        webpush.sendNotification(subscription, payload, { TTL: 3600 })
      )
    );
    await Promise.all(
      results.map(async (result, index) => {
        const code =
          result.status === "rejected"
            ? (result.reason as { statusCode?: number }).statusCode
            : 0;
        if (code === 404 || code === 410) {
          await ctx.runMutation(internal.subscriptions.removeEndpoint, {
            endpoint: target.subscriptions[index]?.endpoint ?? "",
          });
        }
      })
    );
    return {
      sent: results.filter((result) => result.status === "fulfilled").length,
      reason: "sent",
    };
  },
});
