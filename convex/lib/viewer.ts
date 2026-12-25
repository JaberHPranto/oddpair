import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type Ctx = QueryCtx | MutationCtx;

export type ViewerKind = "guest" | "player";

/** Signed-in caller (player or guest), or null when signed out. */
export async function getViewer(ctx: Ctx): Promise<Doc<"users"> | null> {
  const userId = await getAuthUserId(ctx);
  return userId ? await ctx.db.get(userId) : null;
}

export async function requireUser(ctx: Ctx): Promise<Doc<"users">> {
  const user = await getViewer(ctx);
  if (!user) {
    throw new ConvexError({ code: "UNAUTHENTICATED" });
  }
  if (user.role === "suspended") {
    throw new ConvexError({ code: "SUSPENDED" });
  }
  return user;
}

/** A signed-in Google account (not a guest). */
export async function requirePlayer(ctx: Ctx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.isAnonymous) {
    throw new ConvexError({ code: "GUEST_NOT_ALLOWED" });
  }
  return user;
}

/** A player who has picked a username and character. */
export async function requireOnboardedPlayer(ctx: Ctx): Promise<Doc<"users">> {
  const user = await requirePlayer(ctx);
  if (!user.onboardedAt) {
    throw new ConvexError({ code: "ONBOARDING_REQUIRED" });
  }
  return user;
}

export async function requireSuperUser(ctx: Ctx): Promise<Doc<"users">> {
  const user = await requirePlayer(ctx);
  if (user.role !== "superuser") {
    throw new ConvexError({ code: "FORBIDDEN" });
  }
  return user;
}

/**
 * The only shape of a user other players ever see: no name, email or photo
 * from Google.
 */
export function toPublicProfile(user: Doc<"users">) {
  return {
    id: user._id,
    kind: (user.isAnonymous ? "guest" : "player") as ViewerKind,
    displayName: user.isAnonymous
      ? (user.guestNickname ?? "Guest")
      : (user.username ?? null),
    avatarCharacter: user.avatarCharacter ?? null,
    look: user.look ?? null,
  };
}

/** For queries that should quietly return nothing to non-players. */
export async function requireSessionPlayerOrNull(
  ctx: Ctx,
  sessionId: Id<"sessions">
) {
  const user = await getViewer(ctx);
  const session = await ctx.db.get(sessionId);
  if (
    !(user && session) ||
    (session.seat0 !== user._id && session.seat1 !== user._id)
  ) {
    return null;
  }
  return { session, userId: user._id };
}
