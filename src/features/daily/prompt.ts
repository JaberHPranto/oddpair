import { DAILY_QUESTIONS } from "../games/content/daily-questions";
import { hashSeed } from "../games/rng";

/** The same prompt for both players of a duo on a given Dhaka day. */
export function dailyPromptFor(duoId: string, day: string): string {
  return DAILY_QUESTIONS[
    hashSeed(`${duoId}:${day}`) % DAILY_QUESTIONS.length
  ] as string;
}
