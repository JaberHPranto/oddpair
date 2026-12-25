import type { GameEngine, MoveResult, Seat, Turn } from "../engine";
import { otherSeat } from "../engine";
import { normaliseWord, wordProblem } from "../words";

/**
 * Hangman Duo: each player hides a word, then they take turns guessing a
 * letter of the other's word, or the whole word. Wrong letters and wrong
 * solves cost a life.
 *
 * Fairness: results are checked only when both players have taken the same
 * number of turns. Solve it and they don't in the same round: you win. Both
 * solve, or both run out of lives: draw. Run out alone: you lose.
 */

export interface HangmanConfig {
  lives: 5 | 6 | 8;
}

export interface HangmanState {
  config: HangmanConfig;
  /** `guessed[seat]`: letters seat tried against the other's word. */
  guessed: [string[], string[]];
  phase: "secrets" | "guessing" | "done";
  secrets: [string | null, string | null];
  solved: [boolean, boolean];
  turn: Seat;
  turns: [number, number];
  winner: Seat | null;
  wrong: [number, number];
}

export type HangmanMove =
  | { type: "secret"; word: string }
  | { type: "letter"; letter: string }
  | { type: "solve"; word: string };

export interface HangmanSide {
  guessed: string[];
  /** The word with unguessed letters as null; the full word once revealed. */
  pattern: (string | null)[];
  solved: boolean;
  wrong: number;
}

export interface HangmanView {
  config: HangmanConfig;
  /** What I've uncovered of their word. */
  mine: HangmanSide;
  mySecret: string | null;
  phase: HangmanState["phase"];
  secretsSet: [boolean, boolean];
  /** What they've uncovered of my word. */
  theirs: HangmanSide;
  turn: Turn;
  winner: Seat | null;
}

const LETTER = /^[a-z]$/u;
const MIN = 4;
const MAX = 12;
const LIVES = [5, 6, 8] as const;

function fail(error: string): MoveResult<HangmanState> {
  return { ok: false, error };
}

function isSolved(word: string, guessed: string[]) {
  return [...word].every((letter) => guessed.includes(letter));
}

/** The seat whose flag alone is set; null when both or neither are. */
function onlyOne(flags: [boolean, boolean]): Seat | null {
  if (flags[0] === flags[1]) {
    return null;
  }
  return flags[0] ? 0 : 1;
}

function settle(state: HangmanState): HangmanState {
  if (state.turns[0] !== state.turns[1]) {
    return state;
  }
  const [s0, s1] = state.solved;
  if (s0 || s1) {
    return { ...state, phase: "done", winner: onlyOne([s0, s1]) };
  }
  const out: [boolean, boolean] = [
    state.wrong[0] >= state.config.lives,
    state.wrong[1] >= state.config.lives,
  ];
  if (out[0] || out[1]) {
    // Whoever is still standing wins; both out is a draw.
    return { ...state, phase: "done", winner: onlyOne([!out[0], !out[1]]) };
  }
  return state;
}

function setSecret(
  state: HangmanState,
  raw: string,
  seat: Seat
): MoveResult<HangmanState> {
  if (state.phase !== "secrets") {
    return fail("Words are already set");
  }
  if (state.secrets[seat] !== null) {
    return fail("You already picked your word");
  }
  const word = normaliseWord(raw);
  const problem = wordProblem(word, MIN, MAX);
  if (problem) {
    return fail(problem);
  }
  const secrets: HangmanState["secrets"] = [...state.secrets];
  secrets[seat] = word;
  const ready = secrets[0] !== null && secrets[1] !== null;
  return {
    ok: true,
    state: { ...state, secrets, phase: ready ? "guessing" : "secrets" },
  };
}

function takeTurn(
  state: HangmanState,
  move: Exclude<HangmanMove, { type: "secret" }>,
  seat: Seat
): MoveResult<HangmanState> {
  if (state.phase !== "guessing") {
    return fail("Not guessing yet");
  }
  if (state.turn !== seat) {
    return fail("Not your turn");
  }
  if (state.solved[seat] || state.wrong[seat] >= state.config.lives) {
    return fail("You're done this round");
  }
  const target = state.secrets[otherSeat(seat)] as string;
  const guessed: HangmanState["guessed"] = [
    [...state.guessed[0]],
    [...state.guessed[1]],
  ];
  const wrong: HangmanState["wrong"] = [...state.wrong];
  const solved: HangmanState["solved"] = [...state.solved];

  if (move.type === "letter") {
    const letter = move.letter.toLowerCase();
    if (!LETTER.test(letter)) {
      return fail("Pick a letter");
    }
    if (guessed[seat].includes(letter)) {
      return fail("You already tried that letter");
    }
    guessed[seat].push(letter);
    if (!target.includes(letter)) {
      wrong[seat] += 1;
    }
    solved[seat] = isSolved(target, guessed[seat]);
  } else if (normaliseWord(move.word) === target) {
    solved[seat] = true;
  } else {
    wrong[seat] += 1;
  }

  const turns: HangmanState["turns"] = [...state.turns];
  turns[seat] += 1;
  return {
    ok: true,
    state: settle({
      ...state,
      guessed,
      wrong,
      solved,
      turns,
      turn: otherSeat(seat),
    }),
  };
}

function side(
  word: string | null,
  guessed: string[],
  solved: boolean,
  wrong: number,
  reveal: boolean
): HangmanSide {
  const letters = word ? [...word] : [];
  return {
    guessed,
    solved,
    wrong,
    pattern: letters.map((letter) =>
      reveal || solved || guessed.includes(letter) ? letter : null
    ),
  };
}

export const hangmanDuo: GameEngine<
  HangmanConfig,
  HangmanState,
  HangmanMove,
  HangmanView
> = {
  defaultConfig: { lives: 6 },

  parseConfig(raw) {
    const { lives = 6 } = (raw ?? {}) as Record<string, unknown>;
    return LIVES.includes(lives as 6) ? { lives: lives as 5 | 6 | 8 } : null;
  },

  init(config, round) {
    return {
      config,
      phase: "secrets",
      secrets: [null, null],
      guessed: [[], []],
      wrong: [0, 0],
      solved: [false, false],
      turns: [0, 0],
      turn: round % 2 === 0 ? 0 : 1,
      winner: null,
    };
  },

  parseMove(raw) {
    const { type, word, letter } = (raw ?? {}) as Record<string, unknown>;
    if ((type === "secret" || type === "solve") && typeof word === "string") {
      return { type, word: word.slice(0, 40) };
    }
    if (type === "letter" && typeof letter === "string") {
      return { type, letter: letter.slice(0, 1) };
    }
    return null;
  },

  applyMove(state, move, seat) {
    if (state.phase === "done") {
      return fail("The round is over");
    }
    return move.type === "secret"
      ? setSecret(state, move.word, seat)
      : takeTurn(state, move, seat);
  },

  turn(state) {
    if (state.phase === "secrets") {
      return "both";
    }
    return state.phase === "guessing" ? state.turn : null;
  },

  waitingOn(state) {
    return state.phase === "secrets"
      ? ([0, 1] as const).filter((seat) => state.secrets[seat] === null)
      : [];
  },

  outcome: (state) =>
    state.phase === "done" ? { winner: state.winner } : null,

  view(state, seat, reveal) {
    const me: Seat = seat ?? 0;
    const them = otherSeat(me);
    const showAll = reveal || state.phase === "done";
    const theirWord = state.secrets[them];
    return {
      config: state.config,
      phase: state.phase,
      turn: hangmanDuo.turn(state),
      winner: state.winner,
      secretsSet: [state.secrets[0] !== null, state.secrets[1] !== null],
      mySecret: seat === null ? null : state.secrets[me],
      mine: side(
        state.phase === "secrets" ? null : theirWord,
        state.guessed[me],
        state.solved[me],
        state.wrong[me],
        seat !== null && showAll
      ),
      theirs: side(
        seat === null || state.phase === "secrets" ? null : state.secrets[me],
        state.guessed[them],
        state.solved[them],
        state.wrong[them],
        state.phase === "done"
      ),
    };
  },
};
