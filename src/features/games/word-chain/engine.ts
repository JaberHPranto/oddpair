import type { GameEngine, MoveResult, Seat } from "../engine";
import { otherSeat } from "../engine";
import { BUNDLED_COMPOUNDS } from "./compounds";

/**
 * Word Chain: each word must join the previous one into a compound or phrase
 * (front → door → bell). Known pairs are accepted at once; anything else goes
 * to the other player to accept or challenge. A challenged word, a pass or a
 * timed-out turn loses the round. Words can't repeat.
 */

export interface WordChainConfig {
  /** Extra "first second" pairs added by the server from custom words. */
  extraPairs: string[];
  /** Seconds per turn, enforced by the client (0 = no timer). */
  turnSeconds: 0 | 20 | 30 | 60;
}

interface Link {
  by: Seat | null;
  checked: boolean;
  word: string;
}

export interface WordChainState {
  chain: Link[];
  config: WordChainConfig;
  done: boolean;
  endReason: "challenged" | "passed" | "long" | null;
  /** A word waiting for the other player's verdict. */
  pending: { word: string; by: Seat } | null;
  turn: Seat;
  winner: Seat | null;
}

export type WordChainMove =
  | { type: "word"; word: string }
  | { type: "accept" }
  | { type: "challenge" }
  | { type: "pass" };

const WORD = /^[a-z]{2,20}$/u;
const MAX_CHAIN = 40;
const TIMERS = [0, 20, 30, 60] as const;

function pairSet(config: WordChainConfig) {
  return new Set([...BUNDLED_COMPOUNDS, ...config.extraPairs]);
}

/** Words that start a known pair, as possible openers. */
function openers(pairs: Set<string>) {
  const starts = new Set<string>();
  for (const pair of pairs) {
    starts.add(pair.split(" ")[0] as string);
  }
  return [...starts].sort();
}

function end(
  state: WordChainState,
  loser: Seat,
  reason: WordChainState["endReason"]
): WordChainState {
  return {
    ...state,
    done: true,
    winner: otherSeat(loser),
    endReason: reason,
    pending: null,
  };
}

function addWord(
  state: WordChainState,
  word: string,
  by: Seat,
  checked: boolean
): WordChainState {
  const chain = [...state.chain, { word, by, checked }];
  const next = { ...state, chain, pending: null, turn: otherSeat(by) };
  return chain.length >= MAX_CHAIN
    ? { ...next, done: true, winner: null, endReason: "long" }
    : next;
}

function fail(error: string): MoveResult<WordChainState> {
  return { ok: false, error };
}

function playWord(
  state: WordChainState,
  raw: string,
  seat: Seat
): MoveResult<WordChainState> {
  const word = raw.trim().toLowerCase();
  if (!WORD.test(word)) {
    return fail("One word, letters only");
  }
  if (state.chain.some((link) => link.word === word)) {
    return fail("That word was already used");
  }
  const last = state.chain.at(-1)?.word ?? "";
  if (pairSet(state.config).has(`${last} ${word}`)) {
    return { ok: true, state: addWord(state, word, seat, true) };
  }
  return {
    ok: true,
    state: { ...state, pending: { word, by: seat }, turn: otherSeat(seat) },
  };
}

export type WordChainView = WordChainState & { turnOf: Seat | null };

export const wordChain: GameEngine<
  WordChainConfig,
  WordChainState,
  WordChainMove,
  WordChainView
> = {
  defaultConfig: { turnSeconds: 30, extraPairs: [] },

  parseConfig(raw) {
    const { turnSeconds = 30, extraPairs = [] } = (raw ?? {}) as Record<
      string,
      unknown
    >;
    if (!TIMERS.includes(turnSeconds as 0)) {
      return null;
    }
    const extras = Array.isArray(extraPairs)
      ? extraPairs
          .filter((pair): pair is string => typeof pair === "string")
          .slice(0, 2000)
      : [];
    return {
      turnSeconds: turnSeconds as WordChainConfig["turnSeconds"],
      extraPairs: extras,
    };
  },

  init(config, round, rng) {
    const starts = openers(pairSet(config));
    const first = starts[rng.int(0, starts.length - 1)] ?? "front";
    return {
      config,
      chain: [{ word: first, by: null, checked: true }],
      turn: round % 2 === 0 ? 0 : 1,
      pending: null,
      winner: null,
      done: false,
      endReason: null,
    };
  },

  parseMove(raw) {
    const move = (raw ?? {}) as Record<string, unknown>;
    if (move.type === "word" && typeof move.word === "string") {
      return { type: "word", word: move.word.slice(0, 40) };
    }
    if (
      move.type === "accept" ||
      move.type === "challenge" ||
      move.type === "pass"
    ) {
      return { type: move.type };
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
    if (state.pending) {
      if (move.type === "accept") {
        return {
          ok: true,
          state: addWord(state, state.pending.word, state.pending.by, false),
        };
      }
      if (move.type === "challenge") {
        return { ok: true, state: end(state, state.pending.by, "challenged") };
      }
      return fail("Accept or challenge their word first");
    }
    if (move.type === "pass") {
      return { ok: true, state: end(state, seat, "passed") };
    }
    if (move.type !== "word") {
      return fail("Nothing to judge");
    }
    return playWord(state, move.word, seat);
  },

  turn(state) {
    return state.done ? null : state.turn;
  },
  waitingOn: () => [],
  outcome(state) {
    return state.done ? { winner: state.winner } : null;
  },
  view(state) {
    return { ...state, turnOf: state.done ? null : state.turn };
  },
};
