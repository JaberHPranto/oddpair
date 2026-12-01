import type { GameId } from "./catalog";
import { codeBreaker } from "./code-breaker/engine";
import type { AnyGameEngine } from "./engine";

/** Engines for playable games. Server and client both resolve engines here. */
const ENGINES: Partial<Record<GameId, AnyGameEngine>> = {
  "code-breaker": codeBreaker,
};

export function getEngine(id: GameId): AnyGameEngine | null {
  return ENGINES[id] ?? null;
}
