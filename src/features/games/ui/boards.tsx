import type { ComponentType } from "react";
import type { GameId } from "../catalog";
import { CodeBreakerBoard } from "../code-breaker/board";
import { ConnectFourBoard } from "../connect-four/board";
import { CrazyEightsBoard } from "../crazy-eights/board";
import { DotsBoxesBoard } from "../dots-boxes/board";
import { FirstLastBoard } from "../first-last/board";
import { HangmanDuoBoard } from "../hangman-duo/board";
import { HigherLowerBoard } from "../higher-lower/board";
import { KnowMeBoard } from "../know-me/board";
import { MemoryMatchBoard } from "../memory-match/board";
import { SecretWordBoard } from "../secret-word/board";
import { StorySparkBoard } from "../story-spark/board";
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
};
