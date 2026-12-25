import type { Guess } from "../code-breaker/engine";
import { markGuess } from "../code-breaker/engine";
import type { GameEngine, MoveResult, Seat, Turn } from "../engine";
import { otherSeat } from "../engine";
import { normaliseWord, wordProblem } from "../words";

/**
 * Secret Word Duel: each player hides a word, then they take turns guessing
 * the other's. Every guess colours each letter: right spot, wrong spot, or
 * not in the word. Same fairness as Code Breaker: results are checked when
 * both have guessed the same number of times.
 *
 * There's no dictionary: any letters count as a guess, so the word you hide
 * is on your honour.
 */

export interface SecretWordConfig {
  length: 4 | 5 | 6;
  maxGuesses: number;
}

export interface SecretWordState {
  config: SecretWordConfig;
  guesses: [Guess[], Guess[]];
  phase: "secrets" | "guessing" | "done";
  secrets: [string | null, string | null];
  turn: Seat;
  winner: Seat | null;
}

export type SecretWordMove =
  | { type: "secret"; word: string }
  | { type: "guess"; word: string };

export interface SecretWordView {
  config: SecretWordConfig;
  guesses: [Guess[], Guess[]];
  mySecret: string | null;
  opponentSecret: string | null;
  phase: SecretWordState["phase"];
  secretsSet: [boolean, boolean];
  turn: Turn;
  winner: Seat | null;
}

const LENGTHS = [4, 5, 6] as const;

function fail(error: string): MoveResult<SecretWordState> {
  return { ok: false, error };
}

function cracked(guesses: Guess[]) {
  return guesses.some((guess) => guess.marks.every((mark) => mark === "hit"));
}

function settle(state: SecretWordState): SecretWordState {
  const [a, b] = state.guesses;
  if (a.length !== b.length) {
    return state;
  }
  const cracks = [cracked(a), cracked(b)];
  if (cracks[0] || cracks[1]) {
    let winner: Seat | null = null;
    if (cracks[0] !== cracks[1]) {
      winner = cracks[0] ? 0 : 1;
    }
    return { ...state, phase: "done", winner };
  }
  return a.length >= state.config.maxGuesses
    ? { ...state, phase: "done", winner: null }
    : state;
}

export const secretWord: GameEngine<
  SecretWordConfig,
  SecretWordState,
  SecretWordMove,
  SecretWordView
> = {
  defaultConfig: { length: 5, maxGuesses: 8 },

  parseConfig(raw) {
    const { length = 5, maxGuesses = 8 } = (raw ?? {}) as Record<
      string,
      unknown
    >;
    if (!LENGTHS.includes(length as 5)) {
      return null;
    }
    if (
      typeof maxGuesses !== "number" ||
      !Number.isInteger(maxGuesses) ||
      maxGuesses < 4 ||
      maxGuesses > 12
    ) {
      return null;
    }
    return { length: length as 4 | 5 | 6, maxGuesses };
  },

  init(config, round) {
    return {
      config,
      phase: "secrets",
      secrets: [null, null],
      guesses: [[], []],
      turn: round % 2 === 0 ? 0 : 1,
      winner: null,
    };
  },

  parseMove(raw) {
    const { type, word } = (raw ?? {}) as Record<string, unknown>;
    if ((type === "secret" || type === "guess") && typeof word === "string") {
      return { type, word: word.slice(0, 20) };
    }
    return null;
  },

  applyMove(state, move, seat) {
    const word = normaliseWord(move.word);
    const { length } = state.config;
    const problem = wordProblem(word, length, length);
    if (move.type === "secret") {
      if (state.phase !== "secrets") {
        return fail("Words are already set");
      }
      if (state.secrets[seat] !== null) {
        return fail("You already picked your word");
      }
      if (problem) {
        return fail(problem);
      }
      const secrets: SecretWordState["secrets"] = [...state.secrets];
      secrets[seat] = word;
      const ready = secrets[0] !== null && secrets[1] !== null;
      return {
        ok: true,
        state: { ...state, secrets, phase: ready ? "guessing" : "secrets" },
      };
    }
    if (state.phase !== "guessing") {
      return fail("Not guessing yet");
    }
    if (state.turn !== seat) {
      return fail("Not your turn");
    }
    // The other player sees every guess, so the same word checks apply.
    if (problem) {
      return fail(problem);
    }
    const target = state.secrets[otherSeat(seat)] as string;
    const guesses: SecretWordState["guesses"] = [
      [...state.guesses[0]],
      [...state.guesses[1]],
    ];
    guesses[seat].push({ code: word, marks: markGuess(target, word) });
    return {
      ok: true,
      state: settle({ ...state, guesses, turn: otherSeat(seat) }),
    };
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
    const showAll = reveal || state.phase === "done";
    return {
      config: state.config,
      phase: state.phase,
      turn: secretWord.turn(state),
      winner: state.winner,
      guesses: state.guesses,
      mySecret: seat === null ? null : state.secrets[seat],
      opponentSecret:
        seat !== null && showAll ? state.secrets[otherSeat(seat)] : null,
      secretsSet: [state.secrets[0] !== null, state.secrets[1] !== null],
    };
  },
};
