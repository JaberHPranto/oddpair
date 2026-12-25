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
  | { key: string; label: string; kind: "toggle"; note?: string }
  | {
      key: string;
      label: string;
      kind: "choice";
      choices: readonly { value: string | number; label: string }[];
    };

export interface GameMeta {
  category: GameCategory;
  /** Cooperative games (no winner) never count towards ranks. */
  competitive: boolean;
  /** False when nothing is secret, so one-phone mode skips the hand-over. */
  hiddenInfo?: boolean;
  howTo: string;
  id: string;
  minutes: number;
  modes: readonly GameMode[];
  name: string;
  options: readonly ConfigOption[];
  playable: boolean;
  /** Needs two signed-in players for this option value (e.g. the Couple pack). */
  registeredOnly?: { key: string; value: string };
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
    competitive: true,
    usesAi: false,
  },
  {
    id: "higher-lower",
    name: "Higher or Lower",
    tagline: "Guess the number in the fewest tries",
    howTo:
      "Both pick a secret number, then take turns guessing the other's. Every guess gets a hint: higher or lower. Fewest guesses wins.",
    category: "puzzle",
    tone: "sun",
    sticker: "duo-thinking",
    minutes: 5,
    modes: GAME_MODES,
    options: [
      {
        key: "max",
        label: "Range",
        kind: "choice",
        choices: [
          { value: 50, label: "1–50" },
          { value: 100, label: "1–100" },
          { value: 1000, label: "1–1000" },
        ],
      },
    ],
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "word-chain",
    name: "Word Chain",
    tagline: "Front → Door → Bell",
    howTo:
      "Each word must join the last one into a compound or phrase. Known pairs count at once; anything else, the other player accepts or challenges. A failed challenge, a pass or running out of time loses the round.",
    category: "word",
    tone: "mint",
    sticker: "duo-cards",
    minutes: 6,
    modes: GAME_MODES,
    options: [
      {
        key: "turnSeconds",
        label: "Turn timer",
        kind: "choice",
        choices: [
          { value: 20, label: "20 s" },
          { value: 30, label: "30 s" },
          { value: 60, label: "60 s" },
          { value: 0, label: "Off" },
        ],
      },
    ],
    hiddenInfo: false,
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "this-or-that",
    name: "This or That",
    tagline: "See how often you agree",
    howTo:
      "Both pick one of two, then reveal together. No winner, just how in sync you are.",
    category: "couple",
    tone: "bubblegum",
    sticker: "mood-confused",
    minutes: 4,
    modes: GAME_MODES,
    options: [
      {
        key: "count",
        label: "Questions",
        kind: "choice",
        choices: [
          { value: 5, label: "5" },
          { value: 10, label: "10" },
          { value: 15, label: "15" },
        ],
      },
    ],
    playable: true,
    competitive: false,
    usesAi: false,
  },
  {
    id: "know-me",
    name: "How Well Do You Know Me",
    tagline: "Answer, then guess each other's",
    howTo:
      "First answer the questions about yourself. Then guess what the other said. A point for every right guess.",
    category: "couple",
    tone: "grape",
    sticker: "mood-blush",
    minutes: 8,
    modes: ["live", "async"],
    options: [
      {
        key: "pack",
        label: "Pack",
        kind: "choice",
        choices: [
          { value: "classic", label: "Classic" },
          { value: "couple", label: "Couple" },
        ],
      },
      {
        key: "count",
        label: "Questions",
        kind: "choice",
        choices: [
          { value: 5, label: "5" },
          { value: 8, label: "8" },
        ],
      },
    ],
    registeredOnly: { key: "pack", value: "couple" },
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "crazy-eights",
    name: "Crazy Eights Duo",
    tagline: "Shed your hand first",
    howTo:
      "Match the top card's suit or number. Eights are wild and pick the next suit. Can't play? Draw one. First to empty their hand wins.",
    category: "cards",
    tone: "sky",
    sticker: "duo-gaming",
    minutes: 10,
    modes: ["live", "async"],
    options: [
      {
        key: "handSize",
        label: "Hand size",
        kind: "choice",
        choices: [
          { value: 5, label: "5 cards" },
          { value: 7, label: "7 cards" },
        ],
      },
    ],
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "memory-match",
    name: "Memory Match",
    tagline: "Find more pairs than them",
    howTo:
      "Flip two cards. A pair is yours and you go again; a miss passes the turn. Most pairs wins.",
    category: "puzzle",
    tone: "lime",
    sticker: "mood-shocked",
    minutes: 6,
    modes: GAME_MODES,
    options: [
      {
        key: "pairs",
        label: "Board",
        kind: "choice",
        choices: [
          { value: 6, label: "12" },
          { value: 8, label: "16" },
          { value: 10, label: "20" },
          { value: 12, label: "24" },
        ],
      },
      {
        key: "set",
        label: "Cards",
        kind: "choice",
        choices: [
          { value: "duo", label: "Duo" },
          { value: "mood", label: "Moods" },
          { value: "faces", label: "Faces" },
        ],
      },
    ],
    hiddenInfo: false,
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "couple-trivia",
    name: "Couple Trivia",
    tagline: "Head-to-head quiz packs",
    howTo:
      "Same questions for both of you. Answers reveal once you've both picked. Most right answers wins.",
    category: "couple",
    tone: "tangerine",
    sticker: "duo-cheer",
    minutes: 7,
    modes: GAME_MODES,
    options: [
      {
        key: "pack",
        label: "Pack",
        kind: "choice",
        choices: [
          { value: "general", label: "General" },
          { value: "food", label: "Food" },
          { value: "movies", label: "Movies & music" },
        ],
      },
      {
        key: "count",
        label: "Questions",
        kind: "choice",
        choices: [
          { value: 5, label: "5" },
          { value: 10, label: "10" },
        ],
      },
    ],
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "story-spark",
    name: "Story Spark",
    tagline: "Write a story together with an AI storyteller",
    howTo:
      "An AI storyteller writes a scene starring your fox and rabbit. Take turns picking what happens next, or write your own twist. After the last pick, it writes the ending.",
    category: "couple",
    tone: "grape",
    sticker: "duo-cozy",
    minutes: 8,
    modes: GAME_MODES,
    options: [
      {
        key: "genre",
        label: "Story",
        kind: "choice",
        choices: [
          { value: "cozy", label: "Cozy" },
          { value: "adventure", label: "Adventure" },
          { value: "mystery", label: "Mystery" },
          { value: "silly", label: "Silly" },
        ],
      },
      {
        key: "turns",
        label: "Length",
        kind: "choice",
        choices: [
          { value: 3, label: "Short" },
          { value: 5, label: "Medium" },
          { value: 7, label: "Long" },
        ],
      },
    ],
    hiddenInfo: false,
    playable: true,
    competitive: false,
    usesAi: true,
  },
  {
    id: "connect-four",
    name: "Connect Four",
    tagline: "Four in a row wins",
    howTo:
      "Take turns dropping a disc into a column. Line up four of yours across, down or diagonally to win. A full board is a draw.",
    category: "puzzle",
    tone: "sky",
    sticker: "duo-faceoff",
    minutes: 5,
    modes: GAME_MODES,
    options: [],
    hiddenInfo: false,
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "dots-boxes",
    name: "Dots and Boxes",
    tagline: "Close the most boxes",
    howTo:
      "Take turns drawing a line between two dots. Close a box and it's yours, and you draw again. Most boxes when the grid is full wins.",
    category: "puzzle",
    tone: "tangerine",
    sticker: "duo-thinking",
    minutes: 6,
    modes: GAME_MODES,
    options: [
      {
        key: "size",
        label: "Grid",
        kind: "choice",
        choices: [
          { value: 3, label: "3×3" },
          { value: 4, label: "4×4" },
          { value: 5, label: "5×5" },
        ],
      },
    ],
    hiddenInfo: false,
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "hangman-duo",
    name: "Hangman Duo",
    tagline: "Uncover their word before your hearts run out",
    howTo:
      "Each of you hides a word. Take turns guessing a letter of the other's word, or the whole thing. Wrong guesses cost a heart. Solve theirs first to win.",
    category: "word",
    tone: "bubblegum",
    sticker: "duo-oops",
    minutes: 6,
    modes: GAME_MODES,
    options: [
      {
        key: "lives",
        label: "Hearts",
        kind: "choice",
        choices: [
          { value: 5, label: "5" },
          { value: 6, label: "6" },
          { value: 8, label: "8" },
        ],
      },
    ],
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "secret-word",
    name: "Secret Word Duel",
    tagline: "Crack each other's hidden word",
    howTo:
      "Each of you hides a word. Take turns guessing the other's. Every guess colours each letter: right spot, wrong spot, or not in the word. First to crack it wins.",
    category: "word",
    tone: "mint",
    sticker: "duo-detective",
    minutes: 8,
    modes: GAME_MODES,
    options: [
      {
        key: "length",
        label: "Letters",
        kind: "choice",
        choices: [
          { value: 4, label: "4" },
          { value: 5, label: "5" },
          { value: 6, label: "6" },
        ],
      },
    ],
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "first-last",
    name: "First & Last",
    tagline: "Start with the last letter",
    howTo:
      "Each word starts with the last letter of the one before: apple, egg, giraffe… No repeats. Think their word isn't real? Challenge it. Stuck? You lose the round.",
    category: "word",
    tone: "lime",
    sticker: "duo-laugh",
    minutes: 5,
    modes: GAME_MODES,
    options: [
      {
        key: "turnSeconds",
        label: "Turn timer",
        kind: "choice",
        choices: [
          { value: 15, label: "15s" },
          { value: 30, label: "30s" },
          { value: 60, label: "60s" },
          { value: 0, label: "Off" },
        ],
      },
    ],
    hiddenInfo: false,
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "battleship",
    name: "Battleship Hearts",
    tagline: "Find their hidden hearts first",
    howTo:
      "Each of you hides three hearts on a 6×6 grid. Take turns firing at the other's grid. Find every heart first to win.",
    category: "puzzle",
    tone: "coral",
    sticker: "mood-kiss",
    minutes: 8,
    modes: GAME_MODES,
    options: [],
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "speed-tap",
    name: "Speed Tap",
    tagline: "Fastest finger wins",
    howTo:
      "Tap to start, wait for green, then tap as fast as you can. Too early is a false start. Faster tap wins the round; most rounds wins.",
    category: "puzzle",
    tone: "lime",
    sticker: "mood-hype",
    minutes: 3,
    modes: ["together", "live"],
    options: [
      {
        key: "rounds",
        label: "Rounds",
        kind: "choice",
        choices: [
          { value: 3, label: "3" },
          { value: 5, label: "5" },
          { value: 7, label: "7" },
        ],
      },
    ],
    hiddenInfo: false,
    playable: true,
    competitive: true,
    usesAi: false,
  },
  {
    id: "truth-dare",
    name: "Truth or Dare: Couples",
    tagline: "Sweet and silly, never spicy",
    howTo:
      "Take turns picking truth or dare. Answer it or do it, then tap done. Every dare works in person or over the phone.",
    category: "couple",
    tone: "bubblegum",
    sticker: "mood-blush",
    minutes: 10,
    modes: GAME_MODES,
    options: [
      {
        key: "deck",
        label: "Deck",
        kind: "choice",
        choices: [
          { value: "mix", label: "Mix" },
          { value: "sweet", label: "Sweet" },
          { value: "funny", label: "Funny" },
        ],
      },
      {
        key: "cards",
        label: "Cards",
        kind: "choice",
        choices: [
          { value: 6, label: "6" },
          { value: 10, label: "10" },
          { value: 14, label: "14" },
        ],
      },
    ],
    hiddenInfo: false,
    playable: true,
    competitive: false,
    usesAi: false,
  },
  {
    id: "love-language",
    name: "Love Language Quiz",
    tagline: "How do you each feel loved?",
    howTo:
      "Both answer ten quick either/or questions in private, then guess the other's top love language. See both results side by side.",
    category: "couple",
    tone: "grape",
    sticker: "mood-hug",
    minutes: 5,
    modes: GAME_MODES,
    options: [],
    playable: true,
    competitive: false,
    usesAi: false,
  },
  {
    id: "doodle-guess",
    name: "Doodle Guess",
    tagline: "Draw it, they guess it",
    howTo:
      "One of you gets a secret word and draws it. The other has a few tries to guess. Wrong guess? The artist can add more. Swap each round.",
    category: "couple",
    tone: "sun",
    sticker: "duo-laugh",
    minutes: 5,
    modes: GAME_MODES,
    options: [
      {
        key: "tries",
        label: "Guesses",
        kind: "choice",
        choices: [
          { value: 3, label: "3" },
          { value: 5, label: "5" },
        ],
      },
    ],
    playable: true,
    competitive: false,
    usesAi: false,
  },
  {
    id: "draw-together",
    name: "Draw Together",
    tagline: "One canvas, two pens",
    howTo:
      "Get a silly prompt and draw it together on one canvas, at the same time. Tap finished when you're both happy with it.",
    category: "couple",
    tone: "tangerine",
    sticker: "duo-cozy",
    minutes: 5,
    modes: ["together", "live"],
    options: [],
    hiddenInfo: false,
    playable: true,
    competitive: false,
    usesAi: false,
  },
  {
    id: "sliding-puzzle",
    name: "Sliding Puzzle",
    tagline: "Fix the picture in fewer moves",
    howTo:
      "You both get the same scrambled picture. Slide tiles into the gap to put it back together. Fewest moves wins.",
    category: "puzzle",
    tone: "mint",
    sticker: "duo-thinking",
    minutes: 6,
    modes: GAME_MODES,
    options: [
      {
        key: "size",
        label: "Size",
        kind: "choice",
        choices: [
          { value: 3, label: "3×3" },
          { value: 4, label: "4×4" },
        ],
      },
      {
        key: "picture",
        label: "Picture",
        kind: "choice",
        choices: [
          { value: "highfive", label: "High five" },
          { value: "faceoff", label: "Face-off" },
          { value: "cozy", label: "Cosy" },
        ],
      },
    ],
    hiddenInfo: false,
    playable: true,
    competitive: true,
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
