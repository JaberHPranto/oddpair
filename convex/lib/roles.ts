export type Role = "superuser" | "user" | "suspended";

/**
 * Decides a user's role after each sign-in.
 *
 * - The super user is whoever signs in with `SUPER_USER_EMAIL` (Google
 *   verifies the address).
 * - A suspended user stays suspended until changed in the admin console.
 * - Guests (anonymous) never get a role: they aren't accounts yet.
 */
export function resolveRole(input: {
  current: Role | undefined;
  email: string | undefined;
  isAnonymous: boolean;
  superUserEmail: string | undefined;
}): Role | undefined {
  const { current, email, isAnonymous, superUserEmail } = input;
  if (isAnonymous) {
    return current;
  }
  if (current === "suspended") {
    return current;
  }
  const isSuperUser =
    Boolean(email && superUserEmail) &&
    email?.trim().toLowerCase() === superUserEmail?.trim().toLowerCase();
  if (isSuperUser) {
    return "superuser";
  }
  return current === "superuser" ? "superuser" : "user";
}
