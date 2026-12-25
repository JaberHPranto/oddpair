import { ConvexError, v } from "convex/values";
import { checkNickname, checkUsername } from "../src/features/accounts/names";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { deleteGuest } from "./guests";
import { recordOnDuo } from "./lib/play";
import { syncRankVisibility } from "./lib/results";
import { getViewer, requirePlayer, requireUser } from "./lib/viewer";
import type { vSettings } from "./schema";
import { vAvatarCharacter } from "./schema";

async function isUsernameTaken(
  ctx: QueryCtx | MutationCtx,
  usernameLower: string
) {
  const existing = await ctx.db
    .query("users")
    .withIndex("usernameLower", (q) => q.eq("usernameLower", usernameLower))
    .first();
  return existing !== null;
}

export const DEFAULT_SETTINGS = {
  sounds: true,
  music: false,
  haptics: true,
  showOnLeaderboard: true,
  notifications: true,
};

/**
 * The signed-in user's own view of their account. This is the only query
 * that returns the Google email, and only to its owner.
 */
export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) {
      return null;
    }
    return {
      id: user._id,
      kind: user.isAnonymous ? ("guest" as const) : ("player" as const),
      role: user.role ?? null,
      username: user.username ?? null,
      guestNickname: user.guestNickname ?? null,
      avatarCharacter: user.avatarCharacter ?? null,
      email: user.email ?? null,
      onboarded: Boolean(user.onboardedAt),
      settings: { ...DEFAULT_SETTINGS, ...user.settings },
    };
  },
});

export const usernameStatus = query({
  args: { username: v.string() },
  handler: async (ctx, { username }) => {
    const check = checkUsername(username);
    if (!check.ok) {
      return { available: false as const, problem: check.problem };
    }
    const caller = await getViewer(ctx);
    if (caller?.usernameLower === check.value) {
      return { available: true as const, username: check.value };
    }
    if (await isUsernameTaken(ctx, check.value)) {
      return { available: false as const, problem: "taken" as const };
    }
    return { available: true as const, username: check.value };
  },
});

/**
 * Saves username, character, age and terms to the signed-in Google account.
 * Safe to call again (e.g. if the first attempt was interrupted): it never
 * creates a second account and keeps the same username if unchanged.
 */
export const completeOnboarding = mutation({
  args: {
    username: v.string(),
    avatarCharacter: vAvatarCharacter,
    ageConfirmed: v.boolean(),
    termsAccepted: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await requirePlayer(ctx);

    if (!(args.ageConfirmed && args.termsAccepted)) {
      throw new ConvexError({ code: "CONSENT_REQUIRED" });
    }
    const check = checkUsername(args.username);
    if (!check.ok) {
      throw new ConvexError({
        code: "INVALID_USERNAME",
        problem: check.problem,
      });
    }
    if (
      user.usernameLower !== check.value &&
      (await isUsernameTaken(ctx, check.value))
    ) {
      throw new ConvexError({ code: "USERNAME_TAKEN" });
    }

    const now = Date.now();
    await ctx.db.patch(user._id, {
      username: check.value,
      usernameLower: check.value,
      avatarCharacter: args.avatarCharacter,
      ageConfirmedAt: user.ageConfirmedAt ?? now,
      termsAcceptedAt: user.termsAcceptedAt ?? now,
      onboardedAt: user.onboardedAt ?? now,
    });
    return { username: check.value };
  },
});

/** Guests pick a nickname and character when joining from an invite link. */
export const setGuestProfile = mutation({
  args: { nickname: v.string(), avatarCharacter: vAvatarCharacter },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (!user.isAnonymous) {
      throw new ConvexError({ code: "NOT_A_GUEST" });
    }
    const check = checkNickname(args.nickname);
    if (!check.ok) {
      throw new ConvexError({
        code: "INVALID_NICKNAME",
        problem: check.problem,
      });
    }
    await ctx.db.patch(user._id, {
      guestNickname: check.value,
      avatarCharacter: args.avatarCharacter,
    });
    return { nickname: check.value };
  },
});

const CLAIM_TTL = 30 * 60 * 1000;

/**
 * Step 1 of "sign up to keep it": the guest asks for a one-time token right
 * before going to Google. The browser holds it through the redirect.
 */
export const createGuestClaim = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    if (!user.isAnonymous) {
      throw new ConvexError({ code: "NOT_A_GUEST" });
    }
    const token = crypto.randomUUID();
    await ctx.db.insert("guestClaims", {
      token,
      guestId: user._id,
      expiresAt: Date.now() + CLAIM_TTL,
    });
    return { token };
  },
});

/**
 * Step 2, after Google sign-in: moves the guest's games and moves into this
 * account (new or existing) in one transaction, records finished games on
 * duos, then deletes the guest. Safe to call twice: a used token is gone.
 */
export const claimGuest = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await requirePlayer(ctx);
    const claim = await ctx.db
      .query("guestClaims")
      .withIndex("token", (q) => q.eq("token", token))
      .unique();
    if (!claim) {
      return { moved: 0 };
    }
    await ctx.db.delete(claim._id);
    const guest = await ctx.db.get(claim.guestId);
    if (!guest?.isAnonymous || claim.expiresAt < Date.now()) {
      return { moved: 0 };
    }

    const [asSeat0, asSeat1, moves] = await Promise.all([
      ctx.db
        .query("sessions")
        .withIndex("seat0_status", (q) => q.eq("seat0", guest._id))
        .collect(),
      ctx.db
        .query("sessions")
        .withIndex("seat1_status", (q) => q.eq("seat1", guest._id))
        .collect(),
      ctx.db
        .query("moves")
        .withIndex("userId", (q) => q.eq("userId", guest._id))
        .collect(),
    ]);

    const updated = await Promise.all([
      ...asSeat0.map(async (session) => {
        await ctx.db.patch(session._id, { seat0: user._id });
        return { ...session, seat0: user._id };
      }),
      ...asSeat1.map(async (session) => {
        await ctx.db.patch(session._id, { seat1: user._id });
        return { ...session, seat1: user._id };
      }),
    ]);
    await Promise.all(
      moves.map((move) => ctx.db.patch(move._id, { userId: user._id }))
    );
    await Promise.all(
      updated
        .filter((session) => session.status === "finished")
        .map((session) => recordOnDuo(ctx, session))
    );
    await deleteGuest(ctx, guest._id);
    return { moved: updated.length };
  },
});

const vSettingsPatch = v.object({
  sounds: v.optional(v.boolean()),
  music: v.optional(v.boolean()),
  haptics: v.optional(v.boolean()),
  showOnLeaderboard: v.optional(v.boolean()),
  notifications: v.optional(v.boolean()),
  quietStart: v.optional(v.union(v.number(), v.null())),
  quietEnd: v.optional(v.union(v.number(), v.null())),
  timeZone: v.optional(v.string()),
});

function validHour(hour: number | null | undefined) {
  return (
    hour === null ||
    hour === undefined ||
    (Number.isInteger(hour) && hour >= 0 && hour <= 23)
  );
}

/** Saves settings to the account so they follow the player across devices. */
export const updateSettings = mutation({
  args: { patch: vSettingsPatch },
  handler: async (ctx, { patch }) => {
    const user = await requirePlayer(ctx);
    if (!(validHour(patch.quietStart) && validHour(patch.quietEnd))) {
      throw new ConvexError({ code: "INVALID_SETTINGS" });
    }
    const { quietStart, quietEnd, ...rest } = patch;
    const next: typeof vSettings.type = {
      ...DEFAULT_SETTINGS,
      ...user.settings,
    };
    Object.assign(
      next,
      Object.fromEntries(
        Object.entries(rest).filter(([, value]) => value !== undefined)
      )
    );
    if (quietStart !== undefined) {
      next.quietStart = quietStart ?? undefined;
    }
    if (quietEnd !== undefined) {
      next.quietEnd = quietEnd ?? undefined;
    }
    await ctx.db.patch(user._id, { settings: next });
    if (patch.showOnLeaderboard !== undefined) {
      await syncRankVisibility(ctx, user._id);
    }
    return next;
  },
});

export const setAvatar = mutation({
  args: { avatarCharacter: vAvatarCharacter },
  handler: async (ctx, { avatarCharacter }) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, { avatarCharacter });
  },
});

/** Everything OddPair stores about the caller, as JSON for download. */
export const exportData = query({
  args: {},
  handler: async (ctx) => {
    const user = await requirePlayer(ctx);
    const [results, daily, highlights, favorites] = await Promise.all([
      ctx.db
        .query("matchResults")
        .withIndex("user", (q) => q.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("dailyAnswers")
        .withIndex("user", (q) => q.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("highlightMembers")
        .withIndex("user", (q) => q.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("favorites")
        .withIndex("userId", (q) => q.eq("userId", user._id))
        .unique(),
    ]);
    const saved = await Promise.all(
      highlights.map((member) => ctx.db.get(member.highlightId))
    );
    return {
      exportedAt: new Date().toISOString(),
      account: {
        username: user.username,
        email: user.email,
        avatarCharacter: user.avatarCharacter,
        createdAt: new Date(user._creationTime).toISOString(),
        settings: user.settings ?? null,
      },
      favorites: favorites?.gameIds ?? [],
      results: results.map(({ gameId, result, points, counted, day }) => ({
        gameId,
        result,
        points,
        counted,
        day,
      })),
      dailyAnswers: daily.map(({ day, text }) => ({ day, text })),
      highlights: saved
        .filter(Boolean)
        .map((row) => ({ title: row?.title, lines: row?.lines, at: row?.at })),
    };
  },
});

/**
 * Deletes the account and personal data. Past games stay for the other
 * player but no longer show this player's name.
 */
export const deleteAccount = mutation({
  args: { confirm: v.literal("DELETE") },
  handler: async (ctx) => {
    const user = await requirePlayer(ctx);
    const userId = user._id;
    const tables = await Promise.all([
      ctx.db
        .query("matchResults")
        .withIndex("user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("scores")
        .withIndex("user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("favorites")
        .withIndex("userId", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("presence")
        .withIndex("userId", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("pushSubscriptions")
        .withIndex("user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("highlightMembers")
        .withIndex("user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("dailyAnswers")
        .withIndex("user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("duos")
        .withIndex("userA", (q) => q.eq("userA", userId))
        .collect(),
      ctx.db
        .query("duos")
        .withIndex("userB", (q) => q.eq("userB", userId))
        .collect(),
    ]);
    await Promise.all(tables.flat().map((row) => ctx.db.delete(row._id)));
    // Reuses the guest cleanup for auth sessions, tokens, accounts and the user row.
    await deleteGuest(ctx, userId);
  },
});
