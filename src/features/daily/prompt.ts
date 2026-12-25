import { DAILY_QUESTIONS } from "../games/content/daily-questions";
import { hashSeed } from "../games/rng";

/** The same prompt for both players of a duo on a given Dhaka day. */
export function dailyPromptFor(
  duoId: string,
  day: string,
  extra: readonly string[] = []
): string {
  const pool = [...DAILY_QUESTIONS, ...extra];
  return pool[hashSeed(`${duoId}:${day}`) % pool.length] as string;
}
