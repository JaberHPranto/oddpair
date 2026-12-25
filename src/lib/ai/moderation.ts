import { containsProfanity } from "../moderation/profanity";

/**
 * Light output checks for a casual game. Anything flagged is not shown; the
 * credits are refunded and the text goes to the admin review queue.
 */
const BLOCKED_TOPICS = [
  /\b(?:suicide|self[- ]harm|kill (?:yourself|himself|herself))\b/iu,
  /\b(?:rape|molest|porn|nude|naked|sexual)\b/iu,
  /\b(?:cocaine|heroin|meth)\b/iu,
  /\b(?:nazi|terroris[mt])\b/iu,
];

const UNSAFE_CHARS = /[\p{Cc}<>{}`]/gu;
const SPACES = /\s+/gu;

export type ModerationResult = { ok: true } | { ok: false; reason: string };

export function checkAiOutput(text: string): ModerationResult {
  if (containsProfanity(text)) {
    return { ok: false, reason: "profanity" };
  }
  for (const pattern of BLOCKED_TOPICS) {
    if (pattern.test(text)) {
      return { ok: false, reason: "blocked-topic" };
    }
  }
  return { ok: true };
}

/** Player-typed text that goes into a prompt: short, plain, friendly. */
export function cleanPlayerInput(raw: string, max = 120): string | null {
  const text = raw
    .replace(UNSAFE_CHARS, " ")
    .replace(SPACES, " ")
    .trim()
    .slice(0, max);
  if (
    text.length < 2 ||
    containsProfanity(text) ||
    checkAiOutput(text).ok === false
  ) {
    return null;
  }
  return text;
}
