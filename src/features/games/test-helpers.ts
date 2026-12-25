import type { AnyGameEngine, Seat } from "./engine";
import { createRng } from "./rng";

/** Applies moves in order and throws on the first refusal (tests only). */
export function playMoves<State>(
  engine: AnyGameEngine,
  start: State,
  moves: [Seat, unknown][]
): State {
  const rng = createRng(1);
  let state = start;
  for (const [seat, payload] of moves) {
    const move = engine.parseMove(payload);
    if (!move) {
      throw new Error(`Unparseable move ${JSON.stringify(payload)}`);
    }
    const result = engine.applyMove(state, move, seat, rng);
    if (!result.ok) {
      throw new Error(result.error);
    }
    ({ state } = result);
  }
  return state;
}

/** The error a move is refused with, or null if it was accepted. */
export function refusal<State>(
  engine: AnyGameEngine,
  state: State,
  seat: Seat,
  payload: unknown
): string | null {
  const move = engine.parseMove(payload);
  if (!move) {
    return "unparseable";
  }
  const result = engine.applyMove(state, move, seat, createRng(1));
  return result.ok ? null : result.error;
}
