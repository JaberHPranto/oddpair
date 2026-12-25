import type { GameEngine, MoveResult, Seat, Turn } from "../engine";
import { otherSeat } from "../engine";

/**
 * Higher or Lower: both pick a secret number in the range at once, then take
 * turns guessing the other's number with "higher"/"lower" hints. Fewest
 * guesses wins; equal = draw. Like Code Breaker, the result is only checked
 * when both have had the same number of guesses, so the second player always
 * gets their reply.
 */

export interface HigherLowerConfig {
  max: 50 | 100 | 1000;
}
type Hint = "higher" | "lower" | "correct";
export interface HLGuess {
  hint: Hint;
  value: number;
}

export interface HigherLowerState {
  config: HigherLowerConfig;
  guesses: [HLGuess[], HLGuess[]];
  phase: "secrets" | "guessing" | "done";
  secrets: [number | null, number | null];
  turn: Seat;
  winner: Seat | null;
}

export type HigherLowerMove =
  | { type: "secret"; value: number }
  | { type: "guess"; value: number };

export type HigherLowerView = Omit<HigherLowerState, "secrets"> & {
  turnOf: Turn;
  mySecret: number | null;
  opponentSecret: number | null;
  secretsSet: [boolean, boolean];
  /** Narrowed range for the seat's next guess, from its own hints. */
  range: [number, number];
};

const MAXES = [50, 100, 1000] as const;
/** Safety cap: nobody needs more than this many guesses with hints. */
const MAX_GUESSES = 30;

function solved(guesses: HLGuess[]) {
  return guesses.some((guess) => guess.hint === "correct");
}

function settle(state: HigherLowerState): HigherLowerState {
  const [a, b] = state.guesses;
  const doneA = solved(a);
  const doneB = solved(b);
  // Keep going while either still guesses; a solved seat is skipped.
  if (!(doneA && doneB)) {
    if (a.length >= MAX_GUESSES && b.length >= MAX_GUESSES) {
      return { ...state, phase: "done", winner: null };
    }
    let { turn } = state;
    if ((turn === 0 && doneA) || (turn === 1 && doneB)) {
      turn = otherSeat(turn);
    }
    return { ...state, turn };
  }
  let winner: Seat | null = null;
  if (a.length !== b.length) {
    winner = a.length < b.length ? 0 : 1;
  }
  return { ...state, phase: "done", winner };
}

export function rangeFor(guesses: HLGuess[], max: number): [number, number] {
  let low = 1;
  let high = max;
  for (const guess of guesses) {
    if (guess.hint === "higher") {
      low = Math.max(low, guess.value + 1);
    } else if (guess.hint === "lower") {
      high = Math.min(high, guess.value - 1);
    }
  }
  return [low, high];
}

function fail(error: string): MoveResult<HigherLowerState> {
  return { ok: false, error };
}

export const higherLower: GameEngine<
  HigherLowerConfig,
  HigherLowerState,
  HigherLowerMove,
  HigherLowerView
> = {
  defaultConfig: { max: 100 },

  parseConfig(raw) {
    const max = (raw as { max?: unknown } | null)?.max ?? 100;
    return MAXES.includes(max as 50)
      ? { max: max as HigherLowerConfig["max"] }
      : null;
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
    const { type, value } = (raw ?? {}) as Record<string, unknown>;
    if ((type !== "secret" && type !== "guess") || !Number.isInteger(value)) {
      return null;
    }
    return { type, value: value as number };
  },

  applyMove(state, move, seat) {
    if (move.value < 1 || move.value > state.config.max) {
      return fail(`Pick a number from 1 to ${state.config.max}`);
    }
    if (move.type === "secret") {
      if (state.phase !== "secrets" || state.secrets[seat] !== null) {
        return fail("You already picked your number");
      }
      const secrets: HigherLowerState["secrets"] = [...state.secrets];
      secrets[seat] = move.value;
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
    const target = state.secrets[otherSeat(seat)] as number;
    let hint: Hint = "correct";
    if (move.value < target) {
      hint = "higher";
    } else if (move.value > target) {
      hint = "lower";
    }
    const guesses: HigherLowerState["guesses"] = [
      [...state.guesses[0]],
      [...state.guesses[1]],
    ];
    guesses[seat].push({ value: move.value, hint });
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

  outcome(state) {
    return state.phase === "done" ? { winner: state.winner } : null;
  },

  view(state, seat, reveal) {
    const show = reveal || state.phase === "done";
    const { secrets, ...rest } = state;
    return {
      ...rest,
      turnOf: higherLower.turn(state),
      mySecret: seat === null ? null : secrets[seat],
      opponentSecret: seat !== null && show ? secrets[otherSeat(seat)] : null,
      secretsSet: [secrets[0] !== null, secrets[1] !== null],
      range:
        seat === null
          ? [1, state.config.max]
          : rangeFor(state.guesses[seat], state.config.max),
    };
  },
};
