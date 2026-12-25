import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { deleteGuest } from "../guests";
import { dropIfOrphaned } from "./memories";

/**
 * Deletes a player's account and personal data. Past games stay for the other
 * player but no longer show this player's name.
 */
export async function deleteUserData(ctx: MutationCtx, userId: Id<"users">) {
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
      .query("userProgress")
      .withIndex("userId", (q) => q.eq("userId", userId))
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
  // Highlights nobody keeps any more go too, photos included.
  const highlightIds = new Set(
    tables
      .flat()
      .flatMap((row) => ("highlightId" in row ? [row.highlightId] : []))
  );
  await Promise.all([...highlightIds].map((id) => dropIfOrphaned(ctx, id)));
  // Reuses the guest cleanup for auth sessions, tokens, accounts and the user row.
  await deleteGuest(ctx, userId);
}
