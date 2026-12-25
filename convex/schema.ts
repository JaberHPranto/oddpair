import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { AVATAR_CHARACTER_IDS } from "../src/features/accounts/characters";
import { GAME_IDS, GAME_MODES } from "../src/features/games/catalog";

export const vAvatarCharacter = v.union(
  ...AVATAR_CHARACTER_IDS.map((id) => v.literal(id))
);

export const vRole = v.union(
  v.literal("superuser"),
  v.literal("user"),
  v.literal("suspended")
);

export const vGameId = v.union(...GAME_IDS.map((id) => v.literal(id)));
export const vGameMode = v.union(...GAME_MODES.map((mode) => v.literal(mode)));
export const vBestOf = v.union(v.literal(1), v.literal(3), v.literal(5));
export const vSeat = v.union(v.literal(0), v.literal(1));
export const vRoundResult = v.object({ winner: v.union(vSeat, v.null()) });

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

  /**
   * One match between two seats (best of 1/3/5 rounds). Seat 0 is the host.
   * In "together" mode both seats are the host's phone.
   * `roundState` holds the engine state, including secrets: it is never sent
   * to clients directly, only through the engine's `view`.
   */
  sessions: defineTable({
    gameId: vGameId,
    mode: vGameMode,
    config: v.any(),
    bestOf: vBestOf,
    seed: v.string(),
    status: v.union(
      v.literal("waiting"),
      v.literal("playing"),
      v.literal("finished"),
      v.literal("cancelled")
    ),
    seat0: v.id("users"),
    seat1: v.optional(v.id("users")),
    round: v.number(),
    step: v.number(),
    roundState: v.optional(v.any()),
    rounds: v.array(vRoundResult),
    winner: v.optional(v.union(vSeat, v.null())),
    endReason: v.optional(
      v.union(v.literal("played"), v.literal("forfeit"), v.literal("timeout"))
    ),
    /** First session of a rematch chain; series score sums this chain. */
    seriesId: v.optional(v.id("sessions")),
    rematchId: v.optional(v.id("sessions")),
    /** For a rematch waiting on the other player to accept. */
    awaitingSeat: v.optional(vSeat),
    lastMoveAt: v.number(),
    finishedAt: v.optional(v.number()),
  })
    .index("seat0_status", ["seat0", "status"])
    .index("seat1_status", ["seat1", "status"])
    .index("seriesId", ["seriesId"]),

  /** Append-only move log, so a session can be replayed from its seed. */
  moves: defineTable({
    sessionId: v.id("sessions"),
    round: v.number(),
    step: v.number(),
    seat: vSeat,
    userId: v.id("users"),
    payload: v.any(),
  })
    .index("sessionId_round", ["sessionId", "round", "step"])
    .index("userId", ["userId"]),

  /** A link/code invite (anyone) or a direct challenge (one duo partner). */
  invites: defineTable({
    code: v.string(),
    sessionId: v.id("sessions"),
    hostId: v.id("users"),
    kind: v.union(v.literal("link"), v.literal("challenge")),
    toUserId: v.optional(v.id("users")),
    status: v.union(
      v.literal("open"),
      v.literal("used"),
      v.literal("declined"),
      v.literal("expired"),
      v.literal("cancelled")
    ),
    expiresAt: v.number(),
  })
    .index("code", ["code"])
    .index("sessionId", ["sessionId"])
    .index("toUserId_status", ["toUserId", "status"]),

  /** Two registered players who finished a game together. `userA < userB`. */
  duos: defineTable({
    userA: v.id("users"),
    userB: v.id("users"),
    winsA: v.number(),
    winsB: v.number(),
    draws: v.number(),
    lastPlayedAt: v.number(),
  })
    .index("pair", ["userA", "userB"])
    .index("userA", ["userA", "lastPlayedAt"])
    .index("userB", ["userB", "lastPlayedAt"]),

  presence: defineTable({
    userId: v.id("users"),
    lastSeen: v.number(),
    sessionId: v.optional(v.id("sessions")),
    typing: v.boolean(),
  }).index("userId", ["userId"]),

  favorites: defineTable({
    userId: v.id("users"),
    gameIds: v.array(vGameId),
  }).index("userId", ["userId"]),

  /** Daily Question answers: one per player per duo per Dhaka day. */
  dailyAnswers: defineTable({
    duoId: v.id("duos"),
    day: v.string(),
    userId: v.id("users"),
    text: v.string(),
  })
    .index("duo_day", ["duoId", "day"])
    .index("duo_user_day", ["duoId", "userId", "day"]),

  /** Extra Word Chain pairs added by the super user ("front porch"). */
  customWords: defineTable({
    pair: v.string(),
    addedBy: v.id("users"),
  }).index("pair", ["pair"]),

  /** Admin switches per game (M6). A missing row means enabled. */
  gameSettings: defineTable({
    gameId: vGameId,
    enabled: v.boolean(),
  }).index("gameId", ["gameId"]),

  /** One-time tokens that let a guest's games follow them into a Google account. */
  guestClaims: defineTable({
    token: v.string(),
    guestId: v.id("users"),
    expiresAt: v.number(),
  }).index("token", ["token"]),
});
