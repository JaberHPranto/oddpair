import type { GameId } from "./catalog";
import { codeBreaker } from "./code-breaker/engine";
import { coupleTrivia } from "./couple-trivia/engine";
import { crazyEights } from "./crazy-eights/engine";
import type { AnyGameEngine } from "./engine";
import { higherLower } from "./higher-lower/engine";
import { knowMe } from "./know-me/engine";
import { memoryMatch } from "./memory-match/engine";
import { storySpark } from "./story-spark/engine";
import { thisOrThat } from "./this-or-that/engine";
import { wordChain } from "./word-chain/engine";

/** Engines for playable games. Server and client both resolve engines here. */
const ENGINES: Partial<Record<GameId, AnyGameEngine>> = {
  "code-breaker": codeBreaker,
  "higher-lower": higherLower,
  "word-chain": wordChain,
  "this-or-that": thisOrThat,
  "know-me": knowMe,
  "crazy-eights": crazyEights,
  "memory-match": memoryMatch,
  "couple-trivia": coupleTrivia,
  "story-spark": storySpark,
};

export function getEngine(id: GameId): AnyGameEngine | null {
  return ENGINES[id] ?? null;
}
