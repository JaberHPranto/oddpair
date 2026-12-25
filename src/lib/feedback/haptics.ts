import { feedbackPrefs } from "./prefs";

/**
 * Haptic feedback via the Vibration API.
 *
 * Android Chrome supports it; iOS Safari does not, so callers must always pair
 * a haptic with a visual (and later, sound) cue. Every call is a no-op when
 * the user has turned haptics off or the browser lacks support.
 */

export const HAPTIC_PATTERNS = {
  tap: 10,
  success: [20, 40, 20],
  error: [60, 30, 60],
  yourTurn: [30, 50, 30],
  reaction: [15, 25, 15],
} as const satisfies Record<string, number | readonly number[]>;

export type HapticKind = keyof typeof HAPTIC_PATTERNS;

type VibrateFn = (pattern: number | number[]) => boolean;

function getVibrate(): VibrateFn | null {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) {
    return null;
  }
  return navigator.vibrate.bind(navigator);
}

export function vibrate(kind: HapticKind, options: { enabled?: boolean } = {}) {
  const { enabled = feedbackPrefs().haptics } = options;
  const fn = getVibrate();
  if (!(enabled && fn)) {
    return false;
  }
  const pattern = HAPTIC_PATTERNS[kind];
  return fn(typeof pattern === "number" ? pattern : [...pattern]);
}
