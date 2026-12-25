import { DEFAULT_LOOK, lookProblem } from "../src/features/accounts/looks";
import { mutation, query } from "./_generated/server";
import { progressFor } from "./lib/progress";
import { getViewer, requireOnboardedPlayer } from "./lib/viewer";
import { vLook } from "./schema";

/** My progress towards avatar unlocks, and what I'm wearing. Null for guests. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (
      !user ||
      user.isAnonymous ||
      !user.onboardedAt ||
      !user.avatarCharacter
    ) {
      return null;
    }
    return {
      character: user.avatarCharacter,
      progress: await progressFor(ctx, user._id),
      look: user.look ?? DEFAULT_LOOK,
    };
  },
});

/** Wear an unlocked pattern and accessory. */
export const set = mutation({
  args: { look: vLook },
  handler: async (ctx, { look }) => {
    const user = await requireOnboardedPlayer(ctx);
    const problem = lookProblem(look, await progressFor(ctx, user._id));
    if (problem) {
      throw new Error(problem);
    }
    await ctx.db.patch(user._id, { look });
  },
});
