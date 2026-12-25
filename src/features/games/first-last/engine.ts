import type { GameEngine, MoveResult, Seat } from "../engine";
import { otherSeat } from "../engine";
import { normaliseWord, wordProblem } from "../words";

/**
 * First & Last: each word starts with the last letter of the one before
 * (apple → egg → giraffe). Words can't repeat. On your turn you play a word,
 * challenge their last word if you don't think it's real (they lose), or
 * pass (you lose). A timed-out turn counts as a pass.
 */

export interface FirstLastConfig {
  turnSeconds: 0 | 15 | 30 | 60;
}

interface Link {
  by: Seat | null;
  word: string;
}

export interface FirstLastState {
  chain: Link[];
  config: FirstLastConfig;
  done: boolean;
  endReason: "challenged" | "passed" | "long" | null;
  turn: Seat;
  winner: Seat | null;
}

export type FirstLastMove =
  | { type: "word"; word: string }
  | { type: "challenge" }
  | { type: "pass" };

export type FirstLastView = FirstLastState & {
  /** The letter the next word must start with. */
  needs: string;
  turnOf: Seat | null;
};

const TIMERS = [0, 15, 30, 60] as const;
const MAX_CHAIN = 60;
const STARTERS = [
  "apple",
  "banana",
  "cloud",
  "dragon",
  "garden",
  "island",
  "lemon",
  "moon",
  "ocean",
  "pizza",
  "river",
  "sunset",
  "tiger",
  "window",
] as const;

function fail(error: string): MoveResult<FirstLastState> {
  return { ok: false, error };
}

function lastLetter(state: FirstLastState) {
  return (state.chain.at(-1)?.word ?? "a").slice(-1);
}

function end(
  state: FirstLastState,
  loser: Seat,
  endReason: FirstLastState["endReason"]
): FirstLastState {
  return { ...state, done: true, winner: otherSeat(loser), endReason };
}

export const firstLast: GameEngine<
  FirstLastConfig,
  FirstLastState,
  FirstLastMove,
  FirstLastView
> = {
  defaultConfig: { turnSeconds: 30 },

  parseConfig(raw) {
    const { turnSeconds = 30 } = (raw ?? {}) as Record<string, unknown>;
    return TIMERS.includes(turnSeconds as 30)
      ? { turnSeconds: turnSeconds as FirstLastConfig["turnSeconds"] }
      : null;
  },

  init(config, round, rng) {
    const word = STARTERS[rng.int(0, STARTERS.length - 1)] ?? "apple";
    return {
      config,
      chain: [{ word, by: null }],
      turn: round % 2 === 0 ? 0 : 1,
      done: false,
      winner: null,
      endReason: null,
    };
  },

  parseMove(raw) {
    const { type, word } = (raw ?? {}) as Record<string, unknown>;
    if (type === "word" && typeof word === "string") {
      return { type, word: word.slice(0, 40) };
    }
    if (type === "challenge" || type === "pass") {
      return { type };
    }
    return null;
  },

  applyMove(state, move, seat) {
    if (state.done) {
      return fail("The round is over");
    }
    if (state.turn !== seat) {
      return fail("Not your turn");
    }
    if (move.type === "pass") {
      return { ok: true, state: end(state, seat, "passed") };
    }
    if (move.type === "challenge") {
      const author = state.chain.at(-1)?.by;
      if (author === null || author === undefined) {
        return fail("The starting word can't be challenged");
      }
      return { ok: true, state: end(state, author, "challenged") };
    }
    const word = normaliseWord(move.word);
    const problem = wordProblem(word, 3, 20);
    if (problem) {
      return fail(problem);
    }
    const needs = lastLetter(state);
    if (!word.startsWith(needs)) {
      return fail(`Start with "${needs.toUpperCase()}"`);
    }
    if (state.chain.some((link) => link.word === word)) {
      return fail("That word was already used");
    }
    const chain = [...state.chain, { word, by: seat }];
    const next: FirstLastState = { ...state, chain, turn: otherSeat(seat) };
    return {
      ok: true,
      state:
        chain.length >= MAX_CHAIN
          ? { ...next, done: true, winner: null, endReason: "long" }
          : next,
    };
  },

  turn: (state) => (state.done ? null : state.turn),
  waitingOn: () => [],
  outcome: (state) => (state.done ? { winner: state.winner } : null),
  view: (state) => ({
    ...state,
    needs: lastLetter(state),
    turnOf: state.done ? null : state.turn,
  }),
};
