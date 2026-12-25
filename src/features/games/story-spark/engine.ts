import { cleanPlayerInput } from "../../../lib/ai/moderation";
import type { StoryGenre } from "../../../lib/ai/story";
import { STORY_GENRES } from "../../../lib/ai/story";
import type { GameEngine, MoveResult, Seat } from "../engine";
import { otherSeat } from "../engine";

/**
 * Story Spark: an AI storyteller writes a scene and three choices; players
 * take turns picking (or writing) what happens next. After the last pick the
 * AI writes the ending. Cooperative, so nobody wins.
 *
 * Scenes arrive as server-only "ai" moves. While the AI writes, the phase is
 * "waiting-ai"; failures go to "error" so a player can retry.
 */

export interface StorySparkConfig {
  genre: StoryGenre;
  turns: 3 | 5 | 7;
}

type StoryPart =
  | { kind: "story"; text: string }
  | { kind: "pick"; seat: Seat; text: string };

export interface StorySparkState {
  choices: string[];
  config: StorySparkConfig;
  endNote: string | null;
  finale: boolean;
  parts: StoryPart[];
  phase: "waiting-ai" | "choosing" | "error" | "done";
  picks: number;
  turn: Seat;
}

export type StorySparkMove =
  | { type: "choose"; index: number }
  | { type: "write"; text: string }
  | { type: "retry" }
  | { type: "ai"; text: string; choices: string[] }
  | { type: "ai-error" }
  | { type: "ai-unavailable"; note: string };

export type StorySparkView = StorySparkState & { turnOf: Seat | null };

const GENRES = Object.keys(STORY_GENRES) as StoryGenre[];

function fail(error: string): MoveResult<StorySparkState> {
  return { ok: false, error };
}

function pick(
  state: StorySparkState,
  seat: Seat,
  text: string
): StorySparkState {
  const picks = state.picks + 1;
  return {
    ...state,
    parts: [...state.parts, { kind: "pick", seat, text }],
    picks,
    choices: [],
    turn: otherSeat(seat),
    phase: "waiting-ai",
    finale: picks >= state.config.turns,
  };
}

function serverMove(
  state: StorySparkState,
  move: StorySparkMove
): MoveResult<StorySparkState> | null {
  if (move.type === "ai") {
    if (state.phase !== "waiting-ai") {
      return fail("Not waiting for the storyteller");
    }
    const parts: StoryPart[] = [
      ...state.parts,
      { kind: "story", text: move.text },
    ];
    if (state.finale) {
      return {
        ok: true,
        state: { ...state, parts, choices: [], phase: "done" },
      };
    }
    return {
      ok: true,
      state: {
        ...state,
        parts,
        choices: move.choices.slice(0, 3),
        phase: "choosing",
      },
    };
  }
  if (move.type === "ai-error") {
    return { ok: true, state: { ...state, phase: "error" } };
  }
  if (move.type === "ai-unavailable") {
    return { ok: true, state: { ...state, phase: "done", endNote: move.note } };
  }
  return null;
}

export const storySpark: GameEngine<
  StorySparkConfig,
  StorySparkState,
  StorySparkMove,
  StorySparkView
> = {
  defaultConfig: { genre: "cozy", turns: 5 },

  parseConfig(raw) {
    const { genre = "cozy", turns = 5 } = (raw ?? {}) as Record<
      string,
      unknown
    >;
    if (
      !(
        GENRES.includes(genre as StoryGenre) &&
        [3, 5, 7].includes(turns as number)
      )
    ) {
      return null;
    }
    return {
      genre: genre as StoryGenre,
      turns: turns as StorySparkConfig["turns"],
    };
  },

  init(config, round) {
    return {
      config,
      parts: [],
      phase: "waiting-ai",
      turn: round % 2 === 0 ? 0 : 1,
      choices: [],
      picks: 0,
      finale: false,
      endNote: null,
    };
  },

  parseMove(raw) {
    const move = (raw ?? {}) as Record<string, unknown>;
    switch (move.type) {
      case "choose":
        return Number.isInteger(move.index)
          ? { type: "choose", index: move.index as number }
          : null;
      case "write":
        return typeof move.text === "string"
          ? { type: "write", text: move.text }
          : null;
      case "retry":
      case "ai-error":
        return { type: move.type };
      case "ai":
        return typeof move.text === "string" && Array.isArray(move.choices)
          ? {
              type: "ai",
              text: move.text,
              choices: move.choices.filter(
                (choice): choice is string => typeof choice === "string"
              ),
            }
          : null;
      case "ai-unavailable":
        return {
          type: "ai-unavailable",
          note: typeof move.note === "string" ? move.note : "",
        };
      default:
        return null;
    }
  },

  applyMove(state, move, seat) {
    if (state.phase === "done") {
      return fail("The story is over");
    }
    const server = serverMove(state, move);
    if (server) {
      return server;
    }
    if (move.type === "retry") {
      return state.phase === "error"
        ? { ok: true, state: { ...state, phase: "waiting-ai" } }
        : fail("Nothing to retry");
    }
    if (state.phase !== "choosing") {
      return fail("The storyteller is still writing");
    }
    if (state.turn !== seat) {
      return fail("It's the other player's pick");
    }
    if (move.type === "choose") {
      const choice = state.choices[move.index];
      return choice
        ? { ok: true, state: pick(state, seat, choice) }
        : fail("Pick one of the choices");
    }
    if (move.type === "write") {
      const text = cleanPlayerInput(move.text);
      return text
        ? { ok: true, state: pick(state, seat, text) }
        : fail("Keep it short and friendly");
    }
    return fail("That move isn't valid");
  },

  turn(state) {
    return state.phase === "choosing" ? state.turn : null;
  },
  waitingOn: () => [],
  outcome(state) {
    return state.phase === "done" ? { winner: null } : null;
  },
  view(state) {
    return { ...state, turnOf: state.phase === "choosing" ? state.turn : null };
  },
};
