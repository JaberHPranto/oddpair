/**
 * Avatar looks: a background pattern and an accessory, unlocked by playing.
 * Shared by the client and Convex (relative imports only). The server checks
 * unlocks again before saving a look.
 */

export interface Progress {
  /** Best run of wins in counted games. */
  bestStreak: number;
  /** Daily questions answered. */
  daily: number;
  /** Different games finished. */
  distinctGames: number;
  /** Finished games of any kind. */
  games: number;
  /** Different people played with. */
  partners: number;
  /** Wins in counted (ranked) games. */
  wins: number;
}

type ProgressKey = keyof Progress;

interface Unlock {
  id: string;
  label: string;
  /** What it takes, in plain words. */
  need: string;
  stat: ProgressKey;
  threshold: number;
}

export const PATTERNS = [
  {
    id: "plain",
    label: "Plain",
    need: "Always yours",
    stat: "games",
    threshold: 0,
  },
  {
    id: "dots",
    label: "Dots",
    need: "Finish 1 game",
    stat: "games",
    threshold: 1,
  },
  {
    id: "stripes",
    label: "Stripes",
    need: "Finish 10 games",
    stat: "games",
    threshold: 10,
  },
  {
    id: "checker",
    label: "Checks",
    need: "Try 5 different games",
    stat: "distinctGames",
    threshold: 5,
  },
  {
    id: "hearts",
    label: "Hearts",
    need: "Answer 7 daily questions",
    stat: "daily",
    threshold: 7,
  },
  {
    id: "sunburst",
    label: "Sunburst",
    need: "Win 5 ranked games",
    stat: "wins",
    threshold: 5,
  },
  {
    id: "confetti",
    label: "Confetti",
    need: "Try 15 different games",
    stat: "distinctGames",
    threshold: 15,
  },
] as const satisfies readonly Unlock[];

export const ACCESSORIES = [
  {
    id: "none",
    label: "None",
    need: "Always yours",
    stat: "games",
    threshold: 0,
  },
  {
    id: "bow",
    label: "Bow",
    need: "Finish 3 games",
    stat: "games",
    threshold: 3,
  },
  {
    id: "flower",
    label: "Flower",
    need: "Play with 3 different people",
    stat: "partners",
    threshold: 3,
  },
  {
    id: "shades",
    label: "Shades",
    need: "Win 10 ranked games",
    stat: "wins",
    threshold: 10,
  },
  {
    id: "party",
    label: "Party hat",
    need: "Finish 25 games",
    stat: "games",
    threshold: 25,
  },
  {
    id: "crown",
    label: "Crown",
    need: "Win 5 ranked games in a row",
    stat: "bestStreak",
    threshold: 5,
  },
  {
    id: "star",
    label: "Star",
    need: "Finish 50 games",
    stat: "games",
    threshold: 50,
  },
] as const satisfies readonly Unlock[];

export type PatternId = (typeof PATTERNS)[number]["id"];
export type AccessoryId = (typeof ACCESSORIES)[number]["id"];

export interface Look {
  accessory: AccessoryId;
  pattern: PatternId;
}

export const DEFAULT_LOOK: Look = { pattern: "plain", accessory: "none" };

export const PATTERN_IDS = PATTERNS.map((item) => item.id) as [
  PatternId,
  ...PatternId[],
];
export const ACCESSORY_IDS = ACCESSORIES.map((item) => item.id) as [
  AccessoryId,
  ...AccessoryId[],
];

export const EMPTY_PROGRESS: Progress = {
  games: 0,
  wins: 0,
  distinctGames: 0,
  partners: 0,
  daily: 0,
  bestStreak: 0,
};

export function isUnlocked(item: Unlock, progress: Progress) {
  return progress[item.stat] >= item.threshold;
}

/** Returns why a look can't be worn, or null when it's unlocked. */
export function lookProblem(look: Look, progress: Progress): string | null {
  const pattern = PATTERNS.find((item) => item.id === look.pattern);
  const accessory = ACCESSORIES.find((item) => item.id === look.accessory);
  if (!(pattern && accessory)) {
    return "Unknown look";
  }
  if (!isUnlocked(pattern, progress)) {
    return `${pattern.label} unlocks when you ${pattern.need.toLowerCase()}`;
  }
  if (!isUnlocked(accessory, progress)) {
    return `${accessory.label} unlocks when you ${accessory.need.toLowerCase()}`;
  }
  return null;
}

/** How far towards an unlock, 0 to 1. */
export function unlockProgress(item: Unlock, progress: Progress) {
  return item.threshold === 0
    ? 1
    : Math.min(1, progress[item.stat] / item.threshold);
}
