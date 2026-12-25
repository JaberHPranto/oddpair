/**
 * OddPair's calendar runs on Asia/Dhaka (UTC+6, no daylight saving):
 * daily questions, monthly credit resets and leaderboard months.
 */
const OFFSET_MS = 6 * 60 * 60 * 1000;

/** `2026-12-25` for the Dhaka calendar day containing `now`. */
export function dhakaDay(now: number): string {
  return new Date(now + OFFSET_MS).toISOString().slice(0, 10);
}

/** `2026-12` for the Dhaka calendar month containing `now`. */
export function dhakaMonth(now: number): string {
  return dhakaDay(now).slice(0, 7);
}

/** UTC timestamp of the next 1st of the month, 00:00 in Dhaka. */
export function nextDhakaMonthStart(now: number): number {
  const local = new Date(now + OFFSET_MS);
  const start = Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 1);
  return start - OFFSET_MS;
}

/** UTC timestamp of the start of the current Dhaka month. */
export function dhakaMonthStart(now: number): number {
  const local = new Date(now + OFFSET_MS);
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - OFFSET_MS;
}
