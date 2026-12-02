"use client";

/**
 * "Sign up to keep it": the guest's claim token survives the Google redirect
 * in localStorage, then `GuestClaimer` hands it to `users.claimGuest`.
 */
const KEY = "oddpair:guest-claim";

export function saveClaimToken(token: string) {
  try {
    localStorage.setItem(KEY, token);
  } catch {
    // Private mode: the games just won't move over.
  }
}

export function takeClaimToken(): string | null {
  try {
    const token = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    return token;
  } catch {
    return null;
  }
}
