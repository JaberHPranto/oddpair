import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { AVATAR_CHARACTER_IDS } from "../src/features/accounts/characters";

export const vAvatarCharacter = v.union(
  ...AVATAR_CHARACTER_IDS.map((id) => v.literal(id))
);

export const vRole = v.union(
  v.literal("superuser"),
  v.literal("user"),
  v.literal("suspended")
);

/**
 * Users are keyed by Convex Auth: each Google sign-in is an `authAccounts`
 * row holding Google's permanent account id (`sub`), pointing at one user.
 * Every other table references `users._id`, never the email address.
 */
export default defineSchema({
  ...authTables,

  users: defineTable({
    // Set by Convex Auth from the Google profile. Private: never returned
    // to other players.
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    image: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),

    // OddPair profile.
    role: v.optional(vRole),
    username: v.optional(v.string()),
    usernameLower: v.optional(v.string()),
    avatarCharacter: v.optional(vAvatarCharacter),
    guestNickname: v.optional(v.string()),
    ageConfirmedAt: v.optional(v.number()),
    termsAcceptedAt: v.optional(v.number()),
    onboardedAt: v.optional(v.number()),
  })
    .index("email", ["email"])
    .index("usernameLower", ["usernameLower"])
    .index("isAnonymous", ["isAnonymous"]),
});
