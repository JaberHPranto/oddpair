import type { ComponentType } from "react";
import type { GameId } from "../catalog";
import { CodeBreakerBoard } from "../code-breaker/board";
import type { BoardProps } from "./play/types";

/** UI for each playable game. Engines live in `registry.ts`. */
export const BOARDS: Partial<Record<GameId, ComponentType<BoardProps>>> = {
  "code-breaker": CodeBreakerBoard,
};
