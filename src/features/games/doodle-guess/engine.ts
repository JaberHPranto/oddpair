import { DOODLE_WORDS } from "../content/doodle-words";
import type { Stroke } from "../draw-kit";
import { MAX_STROKES, parseStroke } from "../draw-kit";
import type { GameEngine, MoveResult, Seat } from "../engine";
import { otherSeat } from "../engine";

/**
 * Doodle Guess: cooperative. The drawer gets a secret word and sketches it;
 * the guesser has three tries. After a wrong guess the drawer can add more
 * to the drawing. The drawer swaps every round.
 */

export interface DoodleConfig {
  tries: 3 | 5;
}

export interface DoodleState {
  config: DoodleConfig;
  done: boolean;
  drawer: Seat;
  guessed: boolean;
  guesses: string[];
  phase: "draw" | "guess" | "done";
  strokes: Stroke[];
  /** Strokes added since the last hand-over (only these can be undone). */
  undoable: number;
  word: string;
}

export type DoodleMove =
  | { type: "stroke"; stroke: Stroke }
  | { type: "undo" }
  | { type: "ready" }
  | { type: "guess"; text: string }
  | { type: "giveUp" };

export interface DoodleView {
  config: DoodleConfig;
  drawer: Seat;
  guessed: boolean;
  guesses: string[];
  phase: DoodleState["phase"];
  strokes: Stroke[];
  turnOf: Seat | null;
  undoable: number;
  /** The drawer sees it; the guesser only once the round ends. */
  word: string | null;
}

const NON_LETTERS = /[^a-z]/gu;

function fail(error: string): MoveResult<DoodleState> {
  return { ok: false, error };
}

/** "Ice-cream!" and "icecream" both match "ice cream". */
export function sameWord(a: string, b: string) {
  return (
    a.toLowerCase().replace(NON_LETTERS, "") ===
    b.toLowerCase().replace(NON_LETTERS, "")
  );
}

function turnOf(state: DoodleState): Seat | null {
  if (state.phase === "done") {
    return null;
  }
  return state.phase === "draw" ? state.drawer : otherSeat(state.drawer);
}

function drawMove(
  state: DoodleState,
  move: Extract<DoodleMove, { type: "stroke" | "undo" | "ready" }>
): MoveResult<DoodleState> {
  if (move.type === "stroke") {
    if (state.strokes.length >= MAX_STROKES) {
      return fail("The canvas is full");
    }
    return {
      ok: true,
      state: {
        ...state,
        strokes: [...state.strokes, move.stroke],
        undoable: state.undoable + 1,
      },
    };
  }
  if (move.type === "undo") {
    if (state.undoable === 0) {
      return fail("Nothing to undo");
    }
    return {
      ok: true,
      state: {
        ...state,
        strokes: state.strokes.slice(0, -1),
        undoable: state.undoable - 1,
      },
    };
  }
  if (state.strokes.length === 0) {
    return fail("Draw something first");
  }
  return { ok: true, state: { ...state, phase: "guess", undoable: 0 } };
}

export const doodleGuess: GameEngine<
  DoodleConfig,
  DoodleState,
  DoodleMove,
  DoodleView
> = {
  defaultConfig: { tries: 3 },

  parseConfig(raw) {
    const { tries = 3 } = (raw ?? {}) as Record<string, unknown>;
    return tries === 3 || tries === 5 ? { tries } : null;
  },

  init(config, round, rng) {
    return {
      config,
      word: DOODLE_WORDS[rng.int(0, DOODLE_WORDS.length - 1)] ?? "cat",
      drawer: round % 2 === 0 ? 0 : 1,
      phase: "draw",
      strokes: [],
      undoable: 0,
      guesses: [],
      guessed: false,
      done: false,
    };
  },

  parseMove(raw) {
    const { type, stroke, text } = (raw ?? {}) as Record<string, unknown>;
    if (type === "stroke") {
      const parsed = parseStroke(stroke);
      return parsed ? { type, stroke: parsed } : null;
    }
    if (type === "guess" && typeof text === "string" && text.trim()) {
      return { type, text: text.trim().slice(0, 30) };
    }
    if (type === "undo" || type === "ready" || type === "giveUp") {
      return { type };
    }
    return null;
  },

  applyMove(state, move, seat) {
    if (state.phase === "done") {
      return fail("The round is over");
    }
    if (move.type === "giveUp") {
      return { ok: true, state: { ...state, phase: "done", done: true } };
    }
    if (turnOf(state) !== seat) {
      return fail(
        state.phase === "draw" ? "They're still drawing" : "It's their guess"
      );
    }
    if (move.type === "guess") {
      if (state.phase !== "guess") {
        return fail("Wait for the drawing");
      }
      const guesses = [...state.guesses, move.text];
      const right = sameWord(move.text, state.word);
      const out = guesses.length >= state.config.tries;
      let phase: DoodleState["phase"] = "draw";
      if (right || out) {
        phase = "done";
      }
      return {
        ok: true,
        state: {
          ...state,
          guesses,
          guessed: right,
          phase,
          done: phase === "done",
        },
      };
    }
    if (state.phase !== "draw") {
      return fail("Waiting for their guess");
    }
    return drawMove(state, move);
  },

  turn: turnOf,
  waitingOn: () => [],
  outcome: (state) => (state.done ? { winner: null } : null),
  view(state, seat, reveal) {
    const showWord =
      state.done || reveal || (seat !== null && seat === state.drawer);
    return {
      config: state.config,
      drawer: state.drawer,
      phase: state.phase,
      strokes: state.strokes,
      undoable: state.undoable,
      guesses: state.guesses,
      guessed: state.guessed,
      turnOf: turnOf(state),
      word: showWord ? state.word : null,
    };
  },
};
