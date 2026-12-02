/**
 * Minimal profanity check for usernames, guest nicknames and short reaction
 * text. Deliberately small: it catches the obvious words (including common
 * letter swaps like "@" for "a" or "0" for "o") and nothing more.
 */

const BLOCKED_WORDS = [
  "asshole",
  "bastard",
  "bitch",
  "bollocks",
  "cock",
  "cunt",
  "dick",
  "fag",
  "fuck",
  "nazi",
  "nigga",
  "nigger",
  "penis",
  "porn",
  "pussy",
  "rape",
  "retard",
  "sex",
  "shit",
  "slut",
  "twat",
  "vagina",
  "whore",
] as const;

/** Short words that are only blocked as whole words (avoids "Scunthorpe" problems). */
const WHOLE_WORD_ONLY = new Set(["cock", "dick", "fag", "sex", "rape"]);

const LEET: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "8": "b",
  "@": "a",
  $: "s",
  "!": "i",
};

const NON_LETTERS = /[^a-z]+/gu;
const SEPARATORS = /[\s_.-]+/gu;

function normalise(text: string): string {
  return [...text.toLowerCase()].map((char) => LEET[char] ?? char).join("");
}

export function containsProfanity(text: string): boolean {
  const normalised = normalise(text);
  const squashed = normalised.replace(NON_LETTERS, "");
  const words = new Set(
    normalised
      .split(SEPARATORS)
      .map((word) => word.replace(NON_LETTERS, ""))
      .filter(Boolean)
  );

  return BLOCKED_WORDS.some((word) =>
    WHOLE_WORD_ONLY.has(word) ? words.has(word) : squashed.includes(word)
  );
}
