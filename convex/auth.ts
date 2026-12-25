import Google from "@auth/core/providers/google";
import { Anonymous } from "@convex-dev/auth/providers/Anonymous";
import { convexAuth } from "@convex-dev/auth/server";
import { countGuestSignup } from "./lib/guest-limit";
import { resolveRole } from "./lib/roles";

/**
 * Sign-in methods:
 * - Google for players (open sign-up). The account is linked by Google's
 *   permanent id, so a changed Gmail address or display name keeps the same
 *   OddPair user.
 * - Anonymous for guests who join a game from an invite link.
 *
 * Convex env vars: AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, SITE_URL,
 * JWT_PRIVATE_KEY, JWKS (the last two via `npx @convex-dev/auth`),
 * SUPER_USER_EMAIL.
 */
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [Google, Anonymous],
  callbacks: {
    async afterUserCreatedOrUpdated(ctx, { userId, existingUserId }) {
      const user = await ctx.db.get(userId);
      if (!user) {
        return;
      }
      if (user.isAnonymous === true && !existingUserId) {
        await countGuestSignup(ctx);
      }
      const role = resolveRole({
        current: user.role,
        email: user.email,
        isAnonymous: user.isAnonymous === true,
        superUserEmail: process.env.SUPER_USER_EMAIL,
      });
      if (role !== user.role) {
        await ctx.db.patch(userId, { role });
      }
    },
  },
});
