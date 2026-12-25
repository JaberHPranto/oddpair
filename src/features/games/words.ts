import { containsProfanity } from "../../lib/moderation/profanity";

/**
 * Checks for words players type into word games. Returns an error message,
 * or null when the word is fine. Lower-cased, letters only.
 */
const LETTERS = /^[a-z]+$/u;

export function normaliseWord(raw: string): string {
  return raw.trim().toLowerCase();
}

export function wordProblem(
  word: string,
  min: number,
  max: number
): string | null {
  if (!LETTERS.test(word)) {
    return "Letters only, one word";
  }
  if (word.length < min || word.length > max) {
    return min === max
      ? `Use exactly ${min} letters`
      : `Use ${min} to ${max} letters`;
  }
  if (containsProfanity(word)) {
    return "Pick a friendlier word";
  }
  return null;
}
