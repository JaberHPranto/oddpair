import type { GameId } from "./catalog";
import type { Seat } from "./engine";
import { getEngine } from "./registry";
import { stepRng } from "./rng";

export interface ReplayMove {
  payload: unknown;
  round: number;
  seat: Seat;
  step: number;
}

/**
 * Rebuilds the engine state after the first `upTo` moves, using the same
 * seeded randomness as the server. Returns the round being shown.
 */
export function replayState(
  gameId: GameId,
  config: unknown,
  seed: string,
  moves: ReplayMove[],
  upTo: number
) {
  const engine = getEngine(gameId);
  if (!engine) {
    return null;
  }
  const shown = moves.slice(0, upTo);
  const round = shown.at(-1)?.round ?? 0;
  let state = engine.init(config, round, stepRng(seed, round, 0));
  for (const move of shown.filter((entry) => entry.round === round)) {
    const parsed = engine.parseMove(move.payload);
    const result = parsed
      ? engine.applyMove(
          state,
          parsed,
          move.seat,
          stepRng(seed, round, move.step)
        )
      : null;
    if (result?.ok) {
      ({ state } = result);
    }
  }
  return { engine, state, round };
}
