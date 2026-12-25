import type { GameEngine, MoveResult, Seat } from "../engine";

/**
 * Speed Tap: wait for green, then tap as fast as you can. Each phone times
 * its own player (network lag would ruin a shared clock), so the move is
 * the reaction time in milliseconds. Tapping before green is a false start.
 * Faster tap wins the round; most rounds wins.
 */

export interface SpeedTapConfig {
  rounds: 3 | 5 | 7;
}

/** Faster than this is a guess, not a reaction. */
const MIN_REACTION_MS = 100;
const MAX_REACTION_MS = 5000;
export const FALSE_START = -1;

export interface SpeedTapState {
  config: SpeedTapConfig;
  /** How long each round waits before green, in ms (same on both phones). */
  delays: number[];
  done: boolean;
  round: number;
  scores: [number, number];
  /** `times[round][seat]`: ms, FALSE_START, or null before they tap. */
  times: [number | null, number | null][];
}

export interface SpeedTapMove {
  ms: number;
  type: "tap";
}

export interface SpeedTapView {
  config: SpeedTapConfig;
  delay: number;
  done: boolean;
  /** Rounds both players finished, oldest first. */
  finished: [number, number][];
  mine: number | null;
  round: number;
  scores: [number, number];
}

const ROUND_OPTIONS = [3, 5, 7] as const;

function fail(error: string): MoveResult<SpeedTapState> {
  return { ok: false, error };
}

/** Lower is better; a false start always loses. */
function rank(ms: number) {
  return ms === FALSE_START ? Number.POSITIVE_INFINITY : ms;
}

export const speedTap: GameEngine<
  SpeedTapConfig,
  SpeedTapState,
  SpeedTapMove,
  SpeedTapView
> = {
  defaultConfig: { rounds: 5 },

  parseConfig(raw) {
    const { rounds = 5 } = (raw ?? {}) as Record<string, unknown>;
    return ROUND_OPTIONS.includes(rounds as 5)
      ? { rounds: rounds as 3 | 5 | 7 }
      : null;
  },

  init(config, _round, rng) {
    return {
      config,
      delays: Array.from({ length: config.rounds }, () => rng.int(1500, 4500)),
      times: Array.from({ length: config.rounds }, () => [null, null]),
      round: 0,
      scores: [0, 0],
      done: false,
    };
  },

  parseMove(raw) {
    const { type, ms } = (raw ?? {}) as Record<string, unknown>;
    return type === "tap" && typeof ms === "number" && Number.isFinite(ms)
      ? { type, ms: Math.round(ms) }
      : null;
  },

  applyMove(state, move, seat) {
    if (state.done) {
      return fail("The game is over");
    }
    const current = state.times[state.round];
    if (!current || current[seat] !== null) {
      return fail("Wait for the next round");
    }
    const ms =
      move.ms < MIN_REACTION_MS
        ? FALSE_START
        : Math.min(move.ms, MAX_REACTION_MS);
    const times = state.times.map(
      (pair) => [...pair] as [number | null, number | null]
    );
    const row = times[state.round] as [number | null, number | null];
    row[seat] = ms;
    if (row[0] === null || row[1] === null) {
      return { ok: true, state: { ...state, times } };
    }
    const scores: [number, number] = [...state.scores];
    const [a, b] = [rank(row[0]), rank(row[1])];
    if (a < b) {
      scores[0] += 1;
    } else if (b < a) {
      scores[1] += 1;
    }
    const round = state.round + 1;
    return {
      ok: true,
      state: {
        ...state,
        times,
        scores,
        round: Math.min(round, state.config.rounds - 1),
        done: round >= state.config.rounds,
      },
    };
  },

  turn: (state) => (state.done ? null : "both"),
  waitingOn(state) {
    if (state.done) {
      return [];
    }
    const row = state.times[state.round] ?? [null, null];
    return ([0, 1] as const).filter((seat) => row[seat] === null);
  },
  outcome(state) {
    if (!state.done) {
      return null;
    }
    const [a, b] = state.scores;
    if (a === b) {
      return { winner: null };
    }
    return { winner: a > b ? 0 : 1 };
  },
  view(state, seat) {
    const finished = state.times.filter(
      (row): row is [number, number] => row[0] !== null && row[1] !== null
    );
    return {
      config: state.config,
      round: state.round,
      delay: state.delays[state.round] ?? 2000,
      scores: state.scores,
      done: state.done,
      finished,
      mine:
        seat === null || state.done
          ? null
          : (state.times[state.round]?.[seat as Seat] ?? null),
    };
  },
};
