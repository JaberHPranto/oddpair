import type { ComponentType } from "react";
import { BattleshipBoard } from "../battleship/board";
import type { GameId } from "../catalog";
import { CodeBreakerBoard } from "../code-breaker/board";
import { ConnectFourBoard } from "../connect-four/board";
import { CrazyEightsBoard } from "../crazy-eights/board";
import { DoodleGuessBoard } from "../doodle-guess/board";
import { DotsBoxesBoard } from "../dots-boxes/board";
import { DrawTogetherBoard } from "../draw-together/board";
import { FirstLastBoard } from "../first-last/board";
import { HangmanDuoBoard } from "../hangman-duo/board";
import { HigherLowerBoard } from "../higher-lower/board";
import { KnowMeBoard } from "../know-me/board";
import { LoveLanguageBoard } from "../love-language/board";
import { MemoryMatchBoard } from "../memory-match/board";
import { SecretWordBoard } from "../secret-word/board";
import { SlidingPuzzleBoard } from "../sliding-puzzle/board";
import { SpeedTapBoard } from "../speed-tap/board";
import { StorySparkBoard } from "../story-spark/board";
import { TruthDareBoard } from "../truth-dare/board";
import { WordChainBoard } from "../word-chain/board";
import { PickDeckBoard } from "./pick-deck-board";
import type { BoardProps } from "./play/types";

/** UI for each playable game. Engines live in `registry.ts`. */
export const BOARDS: Partial<Record<GameId, ComponentType<BoardProps>>> = {
  "code-breaker": CodeBreakerBoard,
  "higher-lower": HigherLowerBoard,
  "word-chain": WordChainBoard,
  "this-or-that": PickDeckBoard,
  "know-me": KnowMeBoard,
  "crazy-eights": CrazyEightsBoard,
  "memory-match": MemoryMatchBoard,
  "couple-trivia": PickDeckBoard,
  "story-spark": StorySparkBoard,
  "connect-four": ConnectFourBoard,
  "dots-boxes": DotsBoxesBoard,
  "hangman-duo": HangmanDuoBoard,
  "secret-word": SecretWordBoard,
  "first-last": FirstLastBoard,
  battleship: BattleshipBoard,
  "speed-tap": SpeedTapBoard,
  "truth-dare": TruthDareBoard,
  "love-language": LoveLanguageBoard,
  "doodle-guess": DoodleGuessBoard,
  "draw-together": DrawTogetherBoard,
  "sliding-puzzle": SlidingPuzzleBoard,
};
