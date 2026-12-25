import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { AVATAR_CHARACTER_IDS } from "../src/features/accounts/characters";
import { ACCESSORY_IDS, PATTERN_IDS } from "../src/features/accounts/looks";
import { GAME_IDS, GAME_MODES } from "../src/features/games/catalog";

export const vAvatarCharacter = v.union(
  ...AVATAR_CHARACTER_IDS.map((id) => v.literal(id))
);

export const vLook = v.object({
  pattern: v.union(...PATTERN_IDS.map((id) => v.literal(id))),
  accessory: v.union(...ACCESSORY_IDS.map((id) => v.literal(id))),
});

export const vRole = v.union(
  v.literal("superuser"),
  v.literal("user"),
  v.literal("suspended")
);

export const vSettings = v.object({
  sounds: v.boolean(),
  music: v.boolean(),
  haptics: v.boolean(),
  showOnLeaderboard: v.boolean(),
  notifications: v.boolean(),
  /** Quiet hours in the player's own time zone, as hours 0–23. */
  quietStart: v.optional(v.number()),
  quietEnd: v.optional(v.number()),
  timeZone: v.optional(v.string()),
});

export const vReactionSticker = v.string();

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
    /** Unlockable avatar pattern and accessory. */
    look: v.optional(vLook),
    guestNickname: v.optional(v.string()),
    ageConfirmedAt: v.optional(v.number()),
    termsAcceptedAt: v.optional(v.number()),
    onboardedAt: v.optional(v.number()),
    settings: v.optional(vSettings),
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
    /** AI games: the generation currently running for this session. */
    aiCallId: v.optional(v.id("aiCalls")),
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
    /** The prompt as shown that day, so the journal never changes. */
    prompt: v.optional(v.string()),
  })
    .index("duo_day", ["duoId", "day"])
    .index("duo_user_day", ["duoId", "userId", "day"])
    .index("user", ["userId"]),

  /**
   * One row per registered player per finished competitive game against
   * another registered player. `counted` is false past the daily cap.
   */
  matchResults: defineTable({
    userId: v.id("users"),
    opponentId: v.id("users"),
    sessionId: v.id("sessions"),
    gameId: vGameId,
    result: v.union(v.literal("win"), v.literal("draw"), v.literal("loss")),
    points: v.number(),
    counted: v.boolean(),
    day: v.string(),
    month: v.string(),
    at: v.number(),
  })
    .index("user_opponent_day", ["userId", "opponentId", "day"])
    .index("user_opponent", ["userId", "opponentId", "at"])
    .index("user", ["userId", "at"])
    .index("session", ["sessionId"]),

  /** Leaderboard totals per player, period ("all" or "2026-12") and game ("all" or an id). */
  scores: defineTable({
    userId: v.id("users"),
    period: v.string(),
    gameId: v.string(),
    points: v.number(),
    wins: v.number(),
    draws: v.number(),
    losses: v.number(),
    /** Mirrors "show me on leaderboards" off, or a suspended account. */
    hidden: v.boolean(),
  })
    .index("key", ["userId", "period", "gameId"])
    .index("user", ["userId"])
    .index("board", ["period", "gameId", "hidden", "points"]),

  reactions: defineTable({
    sessionId: v.id("sessions"),
    userId: v.id("users"),
    seat: vSeat,
    sticker: vReactionSticker,
    at: v.number(),
  })
    .index("session", ["sessionId", "at"])
    .index("user", ["userId", "at"]),

  /** Saved moments from a result screen, visible to both players. */
  highlights: defineTable({
    sessionId: v.id("sessions"),
    gameId: vGameId,
    players: v.array(v.id("users")),
    savedBy: v.id("users"),
    title: v.string(),
    lines: v.array(v.string()),
    at: v.number(),
    /** Optional photo either player attached (resized, no location data). */
    photo: v.optional(v.id("_storage")),
    photoBy: v.optional(v.id("users")),
  })
    .index("session", ["sessionId"])
    .index("savedBy", ["savedBy", "at"]),

  /** One row per player + highlight so each player can list theirs. */
  highlightMembers: defineTable({
    highlightId: v.id("highlights"),
    userId: v.id("users"),
    at: v.number(),
  })
    .index("user", ["userId", "at"])
    .index("highlight", ["highlightId"]),

  pushSubscriptions: defineTable({
    userId: v.id("users"),
    endpoint: v.string(),
    p256dh: v.string(),
    auth: v.string(),
  })
    .index("user", ["userId"])
    .index("endpoint", ["endpoint"]),

  /**
   * Credits per player. `monthlyLeft` resets to the allowance on the 1st
   * (Dhaka); `bonus` never expires and is spent after the monthly credits.
   */
  creditBalances: defineTable({
    userId: v.id("users"),
    month: v.string(),
    monthlyLeft: v.number(),
    bonus: v.number(),
  }).index("user", ["userId"]),

  /** Append-only record of every credit change. */
  creditLedger: defineTable({
    userId: v.id("users"),
    kind: v.union(
      v.literal("monthly"),
      v.literal("spend"),
      v.literal("refund"),
      v.literal("grant"),
      v.literal("remove")
    ),
    fromMonthly: v.number(),
    fromBonus: v.number(),
    aiCallId: v.optional(v.id("aiCalls")),
    by: v.optional(v.id("users")),
    note: v.optional(v.string()),
    at: v.number(),
  })
    .index("user", ["userId", "at"])
    .index("aiCall", ["aiCallId"]),

  /** One row per AI generation: who paid, what it cost, what happened. */
  aiCalls: defineTable({
    sessionId: v.id("sessions"),
    gameId: vGameId,
    payerId: v.id("users"),
    purpose: v.string(),
    credits: v.number(),
    model: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("done"),
      v.literal("failed"),
      v.literal("flagged"),
      v.literal("cached")
    ),
    promptTokens: v.optional(v.number()),
    completionTokens: v.optional(v.number()),
    costUsd: v.optional(v.number()),
    error: v.optional(v.string()),
    month: v.string(),
    at: v.number(),
  })
    .index("month", ["month", "at"])
    .index("payer", ["payerId", "at"])
    .index("session", ["sessionId"]),

  /** Running AI spend per Dhaka month, and which budget alerts went out. */
  aiBudget: defineTable({
    month: v.string(),
    spentUsd: v.number(),
    alertsSent: v.array(v.number()),
  }).index("month", ["month"]),

  /** Streamed AI text, so both phones watch it appear. */
  aiStreams: defineTable({
    aiCallId: v.id("aiCalls"),
    sessionId: v.id("sessions"),
    text: v.string(),
    done: v.boolean(),
  })
    .index("session", ["sessionId"])
    .index("aiCall", ["aiCallId"]),

  /** Openings reused for identical prompts (only where nothing personal is sent). */
  aiCache: defineTable({
    key: v.string(),
    output: v.string(),
    at: v.number(),
  }).index("key", ["key"]),

  /** AI output or player text held back by moderation, for the super user. */
  moderationQueue: defineTable({
    aiCallId: v.optional(v.id("aiCalls")),
    sessionId: v.optional(v.id("sessions")),
    text: v.string(),
    reason: v.string(),
    status: v.union(v.literal("open"), v.literal("ok"), v.literal("removed")),
    at: v.number(),
  }).index("status", ["status", "at"]),

  /** Public result pages (`/s/<publicId>`), created only when a player shares. */
  shares: defineTable({
    publicId: v.string(),
    sessionId: v.id("sessions"),
    createdBy: v.id("users"),
    gameId: vGameId,
    title: v.string(),
    names: v.array(v.string()),
    characters: v.array(v.string()),
    score: v.optional(v.string()),
    lines: v.array(v.string()),
    at: v.number(),
  })
    .index("publicId", ["publicId"])
    .index("session", ["sessionId"]),

  /** Previous values of `appConfig` keys, for rollback. */
  configHistory: defineTable({
    key: v.string(),
    value: v.any(),
    previous: v.optional(v.any()),
    by: v.id("users"),
    at: v.number(),
  }).index("key", ["key", "at"]),

  /** Questions added from the admin console, mixed into the built-in decks. */
  questions: defineTable({
    deck: v.union(
      v.literal("this-or-that"),
      v.literal("know-me"),
      v.literal("trivia"),
      v.literal("daily")
    ),
    prompt: v.string(),
    options: v.array(v.string()),
    answer: v.optional(v.number()),
    pack: v.optional(v.string()),
    tags: v.array(v.string()),
    couple: v.boolean(),
    active: v.boolean(),
    at: v.number(),
  }).index("deck", ["deck", "active"]),

  /** Refused or suspicious requests, for the abuse screen. */
  abuseEvents: defineTable({
    kind: v.string(),
    userId: v.optional(v.id("users")),
    detail: v.optional(v.string()),
    at: v.number(),
  }).index("at", ["at"]),

  /** Games finished per registered player, for avatar unlocks. */
  userProgress: defineTable({
    userId: v.id("users"),
    games: v.number(),
    gameIds: v.array(v.string()),
  }).index("userId", ["userId"]),

  /** New guest accounts per hour, to cap scripted anonymous sign-ups. */
  guestSignups: defineTable({
    hour: v.number(),
    count: v.number(),
  }).index("hour", ["hour"]),

  featureFlags: defineTable({
    key: v.string(),
    enabled: v.boolean(),
    /** 0–100: share of players who get it (stable per player). */
    percentage: v.number(),
    roles: v.array(v.string()),
    userIds: v.array(v.id("users")),
    description: v.optional(v.string()),
  }).index("key", ["key"]),

  announcements: defineTable({
    title: v.string(),
    body: v.string(),
    imageId: v.optional(v.id("_storage")),
    audience: v.union(
      v.literal("all"),
      v.literal("players"),
      v.literal("guests")
    ),
    startsAt: v.number(),
    endsAt: v.optional(v.number()),
    pinned: v.boolean(),
    createdBy: v.id("users"),
    at: v.number(),
  }).index("startsAt", ["startsAt"]),

  /** Every super-user change, for accountability. */
  auditLog: defineTable({
    actorId: v.id("users"),
    action: v.string(),
    target: v.optional(v.string()),
    detail: v.optional(v.any()),
    at: v.number(),
  }).index("at", ["at"]),

  /** App-wide settings edited from the admin console (kill switch, limits…). */
  appConfig: defineTable({
    key: v.string(),
    value: v.any(),
    updatedBy: v.optional(v.id("users")),
    updatedAt: v.number(),
  }).index("key", ["key"]),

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
