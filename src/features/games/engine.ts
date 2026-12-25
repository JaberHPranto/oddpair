/**
 * The contract every game implements. Engines are pure TypeScript: no React,
 * no Convex, no `Date.now()` or `Math.random()`. The same engine runs in the
 * browser (instant preview) and in Convex (the authority), so both always
 * agree. All randomness comes from the seeded `Rng` passed in.
 *
 * An engine plays one **round**. The session layer handles best-of series,
 * rematches, players and secrets storage.
 */

import type { Rng } from "./rng";

export type Seat = 0 | 1;

export function otherSeat(seat: Seat): Seat {
  return seat === 0 ? 1 : 0;
}

export type MoveResult<State> =
  | { ok: true; state: State }
  | { ok: false; error: string };

interface RoundOutcome {
  /** `null` is a draw. */
  winner: Seat | null;
}

/** Whose move it is: one seat, both at once (e.g. picking secrets), or nobody. */
export type Turn = Seat | "both" | null;

export interface GameEngine<Config, State, Move, View> {
  applyMove: (
    state: State,
    move: Move,
    seat: Seat,
    rng: Rng
  ) => MoveResult<State>;
  defaultConfig: Config;
  /** `round` starts at 0; engines use it to swap who goes first. */
  init: (config: Config, round: number, rng: Rng) => State;
  outcome: (state: State) => RoundOutcome | null;
  /** Validates untrusted config (from the client or the admin console). */
  parseConfig: (raw: unknown) => Config | null;
  /** Validates an untrusted move payload. */
  parseMove: (raw: unknown) => Move | null;
  turn: (state: State) => Turn;
  /**
   * What `seat` may see. `null` is a spectator (or the hand-over screen).
   * Secrets of the other seat must be hidden until `reveal` is true.
   */
  view: (state: State, seat: Seat | null, reveal: boolean) => View;
  /** Seats that still owe a move when `turn` is `"both"`. */
  waitingOn: (state: State) => Seat[];
}

/**
 * Move types only the server may send (AI results). `sessions.move` rejects
 * them from players; engines still accept them so replays work.
 */
export const SERVER_MOVE_TYPES = new Set(["ai", "ai-error", "ai-unavailable"]);

/** An engine with its types erased, for the registry and the server. */
// biome-ignore lint/suspicious/noExplicitAny: type erasure point for the registry
export type AnyGameEngine = GameEngine<any, any, any, any>;
