// Relative import: this file is also bundled by Convex, which ignores tsconfig paths.
import { containsProfanity } from "../../lib/moderation/profanity";

/** Rules for public usernames (registered players) and guest nicknames. */

const USERNAME_MIN = 3;
export const USERNAME_MAX = 15;
const USERNAME_PATTERN = /^[a-z0-9_]+$/u;

const NICKNAME_MIN = 2;
const NICKNAME_MAX = 15;
const NICKNAME_PATTERN = /^[\p{L}\p{M}\p{N} _'-]+$/u;

const LEADING_AT = /^@/u;
const WHITESPACE_RUN = /\s+/gu;

const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "guest",
  "help",
  "mod",
  "moderator",
  "null",
  "oddpair",
  "official",
  "root",
  "support",
  "system",
  "undefined",
]);

export type NameProblem =
  | "too-short"
  | "too-long"
  | "bad-characters"
  | "reserved"
  | "not-allowed";

export type NameCheck =
  | { ok: true; value: string }
  | { ok: false; problem: NameProblem };

/** Usernames are stored lowercase, so `Pranto_Fox` and `pranto_fox` collide. */
export function normaliseUsername(raw: string): string {
  return raw.trim().replace(LEADING_AT, "").toLowerCase();
}

export function checkUsername(raw: string): NameCheck {
  const value = normaliseUsername(raw);
  if (value.length < USERNAME_MIN) {
    return { ok: false, problem: "too-short" };
  }
  if (value.length > USERNAME_MAX) {
    return { ok: false, problem: "too-long" };
  }
  if (!USERNAME_PATTERN.test(value)) {
    return { ok: false, problem: "bad-characters" };
  }
  if (RESERVED_USERNAMES.has(value)) {
    return { ok: false, problem: "reserved" };
  }
  if (containsProfanity(value)) {
    return { ok: false, problem: "not-allowed" };
  }
  return { ok: true, value };
}

export function checkNickname(raw: string): NameCheck {
  const value = raw.trim().replace(WHITESPACE_RUN, " ");
  if (value.length < NICKNAME_MIN) {
    return { ok: false, problem: "too-short" };
  }
  if (value.length > NICKNAME_MAX) {
    return { ok: false, problem: "too-long" };
  }
  if (!NICKNAME_PATTERN.test(value)) {
    return { ok: false, problem: "bad-characters" };
  }
  if (containsProfanity(value)) {
    return { ok: false, problem: "not-allowed" };
  }
  return { ok: true, value };
}

const MESSAGES: Record<NameProblem, string> = {
  "too-short": "Too short",
  "too-long": "Too long",
  "bad-characters": "Only letters, numbers and _",
  reserved: "That name is reserved",
  "not-allowed": "Please pick another name",
};

export function describeNameProblem(problem: NameProblem): string {
  return MESSAGES[problem];
}
