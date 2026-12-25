import { battleship } from "./battleship/engine";
import type { GameId } from "./catalog";
import { codeBreaker } from "./code-breaker/engine";
import { connectFour } from "./connect-four/engine";
import { coupleTrivia } from "./couple-trivia/engine";
import { crazyEights } from "./crazy-eights/engine";
import { doodleGuess } from "./doodle-guess/engine";
import { dotsBoxes } from "./dots-boxes/engine";
import { drawTogether } from "./draw-together/engine";
import type { AnyGameEngine } from "./engine";
import { firstLast } from "./first-last/engine";
import { hangmanDuo } from "./hangman-duo/engine";
import { higherLower } from "./higher-lower/engine";
import { knowMe } from "./know-me/engine";
import { loveLanguage } from "./love-language/engine";
import { memoryMatch } from "./memory-match/engine";
import { secretWord } from "./secret-word/engine";
import { slidingPuzzle } from "./sliding-puzzle/engine";
import { speedTap } from "./speed-tap/engine";
import { storySpark } from "./story-spark/engine";
import { thisOrThat } from "./this-or-that/engine";
import { truthDare } from "./truth-dare/engine";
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
  "connect-four": connectFour,
  "dots-boxes": dotsBoxes,
  "hangman-duo": hangmanDuo,
  "secret-word": secretWord,
  "first-last": firstLast,
  battleship,
  "speed-tap": speedTap,
  "truth-dare": truthDare,
  "love-language": loveLanguage,
  "doodle-guess": doodleGuess,
  "draw-together": drawTogether,
  "sliding-puzzle": slidingPuzzle,
};

export function getEngine(id: GameId): AnyGameEngine | null {
  return ENGINES[id] ?? null;
}
