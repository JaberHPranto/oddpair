import { ConvexError, v } from "convex/values";
import { checkNickname, checkUsername } from "../src/features/accounts/names";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { getViewer, requirePlayer, requireUser } from "./lib/viewer";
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
