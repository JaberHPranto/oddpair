import { ConvexError, v } from "convex/values";
import { getGame } from "../src/features/games/catalog";
import { normaliseInviteCode } from "../src/features/invites/code";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internalMutation, mutation, query } from "./_generated/server";
import { maybeRequestAi } from "./lib/ai-flow";
import { nameOf, notifyUser } from "./lib/notify";
import { closeInvites, initRound } from "./lib/play";
import { getViewer, requireUser, toPublicProfile } from "./lib/viewer";

export type InviteStatus =
  | "open"
  | "expired"
  | "full"
  | "cancelled"
  | "not-found"
  | "not-for-you"
  | "own-invite";

async function findByCode(ctx: QueryCtx | MutationCtx, raw: string) {
  const code = normaliseInviteCode(raw);
  if (!code) {
    return null;
  }
  const invites = await ctx.db
    .query("invites")
    .withIndex("code", (q) => q.eq("code", code))
    .collect();
  // Codes are only unique among open invites; prefer the open/newest one.
  return (
    invites.find((invite) => invite.status === "open") ??
    invites.sort((a, b) => b._creationTime - a._creationTime)[0] ??
    null
  );
}

function statusFor(
  invite: Doc<"invites">,
  session: Doc<"sessions"> | null,
  viewer: Doc<"users"> | null,
  now: number
): InviteStatus {
  if (
    !session ||
    invite.status === "cancelled" ||
    session.status === "cancelled"
  ) {
    return "cancelled";
  }
  if (viewer && invite.hostId === viewer._id) {
    return "own-invite";
  }
  if (invite.status === "used" || session.seat1) {
    return "full";
  }
  if (invite.status !== "open" || invite.expiresAt <= now) {
    return "expired";
  }
  if (invite.kind === "challenge" && invite.toUserId !== viewer?._id) {
    return "not-for-you";
  }
  return "open";
}

/**
 * Public details for the invite page and link previews. Works signed out.
 * Reveals only the host's username/character and the game settings.
 */
export const lookup = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const invite = await findByCode(ctx, code);
    if (!invite) {
      return { status: "not-found" as const };
    }
    const [session, host, viewer] = await Promise.all([
      ctx.db.get(invite.sessionId),
      ctx.db.get(invite.hostId),
      getViewer(ctx),
    ]);
    const status = statusFor(invite, session, viewer, Date.now());
    if (!(session && host)) {
      return { status: "not-found" as const };
    }
    // The joiner may already be seated (e.g. reopened the link after joining).
    const alreadyIn = Boolean(viewer && session.seat1 === viewer._id);
    return {
      status: alreadyIn ? ("joined" as const) : status,
      code: invite.code,
      sessionId: alreadyIn || status === "own-invite" ? session._id : null,
      gameId: session.gameId,
      mode: session.mode,
      bestOf: session.bestOf,
      config: session.config,
      host: toPublicProfile(host),
      expiresAt: invite.expiresAt,
      guestsAllowed: (() => {
        const rule = getGame(session.gameId).registeredOnly;
        return !(rule && session.config?.[rule.key] === rule.value);
      })(),
    };
  },
});

/**
 * Takes the open seat. Signed-in players and guests (anonymous sign-in with a
 * nickname) can join. Starts the game for both players.
 */
export const join = mutation({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const user = await requireUser(ctx);
    if (user.isAnonymous ? !user.guestNickname : !user.onboardedAt) {
      throw new ConvexError({ code: "PROFILE_REQUIRED" });
    }
    const invite = await findByCode(ctx, code);
    if (!invite) {
      throw new ConvexError({ code: "INVITE_NOT_FOUND" });
    }
    const session = await ctx.db.get(invite.sessionId);
    if (session?.seat1 === user._id) {
      return { sessionId: session._id };
    }
    const now = Date.now();
    const rule = session ? getGame(session.gameId).registeredOnly : undefined;
    if (
      user.isAnonymous &&
      rule &&
      session?.config?.[rule.key] === rule.value
    ) {
      throw new ConvexError({ code: "REGISTERED_ONLY" });
    }
    const status = statusFor(invite, session, user, now);
    if (status !== "open" || !session || session.status !== "waiting") {
      if (status === "expired" && invite.status === "open") {
        await ctx.db.patch(invite._id, { status: "expired" });
      }
      throw new ConvexError({
        code: `INVITE_${status.toUpperCase().replaceAll("-", "_")}`,
      });
    }
    await ctx.db.patch(session._id, {
      seat1: user._id,
      status: "playing",
      roundState: initRound(session),
      lastMoveAt: now,
    });
    await closeInvites(ctx, session._id, "used");
    await maybeRequestAi(ctx, session._id);
    await notifyUser(ctx, {
      userId: session.seat0,
      kind: "joined",
      sessionId: session._id,
      body: `${nameOf(user)} joined your ${getGame(session.gameId).name} game`,
    });
    return { sessionId: session._id };
  },
});

/** Challenges waiting for me (Home cards). */
export const myChallenges = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user || user.isAnonymous) {
      return [];
    }
    const now = Date.now();
    const invites = await ctx.db
      .query("invites")
      .withIndex("toUserId_status", (q) =>
        q.eq("toUserId", user._id).eq("status", "open")
      )
      .collect();
    const live = invites.filter((invite) => invite.expiresAt > now);
    return await Promise.all(
      live.map(async (invite) => {
        const [session, host] = await Promise.all([
          ctx.db.get(invite.sessionId),
          ctx.db.get(invite.hostId),
        ]);
        return {
          id: invite._id,
          code: invite.code,
          gameId: session?.gameId ?? null,
          mode: session?.mode ?? null,
          bestOf: session?.bestOf ?? 1,
          from: host ? toPublicProfile(host) : null,
          expiresAt: invite.expiresAt,
        };
      })
    );
  },
});

export const decline = mutation({
  args: { inviteId: v.id("invites") },
  handler: async (ctx, { inviteId }) => {
    const user = await requireUser(ctx);
    const invite = await ctx.db.get(inviteId);
    if (!invite || invite.toUserId !== user._id || invite.status !== "open") {
      throw new ConvexError({ code: "INVITE_NOT_FOUND" });
    }
    await ctx.db.patch(invite._id, { status: "declined" });
    await ctx.db.patch(invite.sessionId, {
      status: "cancelled",
      finishedAt: Date.now(),
    });
  },
});

/** Scheduled at creation: closes the invite and the empty session at expiry. */
export const expire = internalMutation({
  args: { inviteId: v.id("invites") },
  handler: async (ctx, { inviteId }) => {
    const invite = await ctx.db.get(inviteId);
    if (invite?.status !== "open") {
      return;
    }
    await ctx.db.patch(invite._id, { status: "expired" });
    const session = await ctx.db.get(invite.sessionId);
    if (session?.status === "waiting") {
      await ctx.db.patch(session._id, {
        status: "cancelled",
        finishedAt: Date.now(),
      });
    }
  },
});
