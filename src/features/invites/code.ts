/**
 * Six-character game codes. The alphabet skips O, 0, I and 1 so codes are
 * easy to read aloud and type. 32^6 ≈ 1 billion codes.
 */
const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const INVITE_CODE_LENGTH = 6;

const SEPARATORS = /[\s·-]/gu;
const VALID = /^[A-HJ-NP-Z2-9]{6}$/u;

export function generateInviteCode(random: () => number = Math.random): string {
  let code = "";
  for (let index = 0; index < INVITE_CODE_LENGTH; index += 1) {
    code += INVITE_ALPHABET.charAt(
      Math.floor(random() * INVITE_ALPHABET.length)
    );
  }
  return code;
}

/** Uppercases and strips spaces/dots/dashes; `null` if it can't be a code. */
export function normaliseInviteCode(raw: string): string | null {
  const code = raw.replace(SEPARATORS, "").toUpperCase();
  return VALID.test(code) ? code : null;
}

/** Keeps only characters that can appear in a code (for the 6-box input). */
export function filterInviteInput(raw: string): string {
  return raw
    .toUpperCase()
    .split("")
    .filter((char) => INVITE_ALPHABET.includes(char))
    .join("")
    .slice(0, INVITE_CODE_LENGTH);
}

/** `K7Q2XM` → `K7Q·2XM` for display. */
export function formatInviteCode(code: string): string {
  return `${code.slice(0, 3)}·${code.slice(3)}`;
}
