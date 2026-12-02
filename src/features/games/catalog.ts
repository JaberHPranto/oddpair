import type { StickerName } from "../../components/ui/sticker";
import type { Tone } from "../../components/ui/tones";

/**
 * Every game OddPair knows about. `playable` games have an engine in
 * `registry.ts`; the rest show as "coming soon". Kept free of React and
 * Convex imports so both sides can read it.
 */

export const GAME_MODES = ["together", "live", "async"] as const;
export type GameMode = (typeof GAME_MODES)[number];

export const MODE_LABELS: Record<GameMode, { title: string; note: string }> = {
  together: { title: "One phone", note: "Pass it back and forth" },
  live: { title: "Two phones", note: "Play at the same time" },
  async: { title: "Take turns", note: "Move whenever, we'll ping you" },
};

export const BEST_OF = [1, 3, 5] as const;
export type BestOf = (typeof BEST_OF)[number];

export type GameCategory = "word" | "puzzle" | "couple" | "cards";

export type ConfigOption =
  | { key: string; label: string; kind: "stepper"; min: number; max: number }
  | { key: string; label: string; kind: "toggle"; note?: string };

export interface GameMeta {
  category: GameCategory;
  howTo: string;
  id: string;
  minutes: number;
  modes: readonly GameMode[];
  name: string;
  options: readonly ConfigOption[];
  playable: boolean;
  sticker: StickerName;
  tagline: string;
  tone: Tone;
  usesAi: boolean;
}

export const GAMES = [
  {
    id: "code-breaker",
    name: "Code Breaker",
    tagline: "Crack each other's secret code",
    howTo:
      "Pick a secret code, then take turns guessing theirs. Every guess shows which digits are right, and which are in the wrong spot.",
    category: "puzzle",
    tone: "coral",
    sticker: "duo-detective",
    minutes: 8,
    modes: GAME_MODES,
    options: [
      { key: "digits", label: "Digits", kind: "stepper", min: 3, max: 5 },
      {
        key: "allowRepeats",
        label: "Repeated digits",
        kind: "toggle",
        note: "e.g. 1123",
      },
    ],
    playable: true,
    usesAi: false,
  },
  {
    id: "higher-lower",
    name: "Higher or Lower",
    tagline: "Guess the number in the fewest tries",
    howTo: "One picks a number, the other guesses. Hints say higher or lower.",
    category: "puzzle",
    tone: "sun",
    sticker: "duo-thinking",
    minutes: 5,
    modes: GAME_MODES,
    options: [],
    playable: false,
    usesAi: false,
  },
  {
    id: "word-chain",
    name: "Word Chain",
    tagline: "Front → Door → Bell",
    howTo: "Each word must join the last one to make a compound or phrase.",
    category: "word",
    tone: "mint",
    sticker: "duo-cards",
    minutes: 6,
    modes: GAME_MODES,
    options: [],
    playable: false,
    usesAi: false,
  },
  {
    id: "this-or-that",
    name: "This or That",
    tagline: "See how often you agree",
    howTo: "Both pick an option, then reveal together.",
    category: "couple",
    tone: "bubblegum",
    sticker: "mood-confused",
    minutes: 4,
    modes: GAME_MODES,
    options: [],
    playable: false,
    usesAi: false,
  },
  {
    id: "know-me",
    name: "How Well Do You Know Me",
    tagline: "Answer, then guess each other's",
    howTo: "Answer about yourself, then guess what they said.",
    category: "couple",
    tone: "grape",
    sticker: "mood-blush",
    minutes: 8,
    modes: GAME_MODES,
    options: [],
    playable: false,
    usesAi: false,
  },
  {
    id: "crazy-eights",
    name: "Crazy Eights Duo",
    tagline: "Shed your hand first",
    howTo: "Match suit or number; eights change the suit.",
    category: "cards",
    tone: "sky",
    sticker: "duo-gaming",
    minutes: 10,
    modes: GAME_MODES,
    options: [],
    playable: false,
    usesAi: false,
  },
  {
    id: "memory-match",
    name: "Memory Match",
    tagline: "Find more pairs than them",
    howTo: "Flip two cards; keep pairs and go again.",
    category: "puzzle",
    tone: "lime",
    sticker: "mood-shocked",
    minutes: 6,
    modes: GAME_MODES,
    options: [],
    playable: false,
    usesAi: false,
  },
  {
    id: "couple-trivia",
    name: "Couple Trivia",
    tagline: "Head-to-head quiz packs",
    howTo: "Same questions, fastest right answer wins.",
    category: "couple",
    tone: "tangerine",
    sticker: "duo-cheer",
    minutes: 7,
    modes: ["together", "live"],
    options: [],
    playable: false,
    usesAi: false,
  },
] as const satisfies readonly GameMeta[];

export type GameId = (typeof GAMES)[number]["id"];

export const GAME_IDS = GAMES.map((game) => game.id) as [GameId, ...GameId[]];

export function isGameId(value: string): value is GameId {
  return (GAME_IDS as readonly string[]).includes(value);
}

export function getGame(id: GameId): GameMeta {
  const game = GAMES.find((entry) => entry.id === id);
  if (!game) {
    throw new Error(`Unknown game: ${id}`);
  }
  return game;
}
