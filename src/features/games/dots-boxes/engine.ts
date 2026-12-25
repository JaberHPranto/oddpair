import type { GameEngine, MoveResult, Seat } from "../engine";
import { otherSeat } from "../engine";

/**
 * Dots and Boxes: take turns drawing a line between two dots. Close a box
 * and it's yours, and you draw again. Most boxes when the grid is full wins.
 *
 * Lines for an n×n grid of boxes: `h` has (n+1) rows of n lines, `v` has
 * n rows of (n+1) lines, both row-major.
 */

export interface DotsBoxesConfig {
  size: 3 | 4 | 5;
}

export interface DotsBoxesState {
  boxes: (Seat | null)[];
  config: DotsBoxesConfig;
  done: boolean;
  h: (Seat | null)[];
  last: { kind: "h" | "v"; index: number } | null;
  scores: [number, number];
  turn: Seat;
  v: (Seat | null)[];
}

export interface DotsBoxesMove {
  index: number;
  kind: "h" | "v";
  type: "line";
}

export type DotsBoxesView = DotsBoxesState & { turnOf: Seat | null };

const SIZES = [3, 4, 5] as const;

/** The four line slots around box `box`. */
function sides(size: number, box: number) {
  const row = Math.floor(box / size);
  const column = box % size;
  return {
    top: row * size + column,
    bottom: (row + 1) * size + column,
    left: row * (size + 1) + column,
    right: row * (size + 1) + column + 1,
  };
}

/** Boxes touching a line. */
function boxesBeside(size: number, kind: "h" | "v", index: number): number[] {
  if (kind === "h") {
    const row = Math.floor(index / size);
    const column = index % size;
    return [row - 1, row]
      .filter((r) => r >= 0 && r < size)
      .map((r) => r * size + column);
  }
  const row = Math.floor(index / (size + 1));
  const column = index % (size + 1);
  return [column - 1, column]
    .filter((c) => c >= 0 && c < size)
    .map((c) => row * size + c);
}

function fail(error: string): MoveResult<DotsBoxesState> {
  return { ok: false, error };
}

export const dotsBoxes: GameEngine<
  DotsBoxesConfig,
  DotsBoxesState,
  DotsBoxesMove,
  DotsBoxesView
> = {
  defaultConfig: { size: 4 },

  parseConfig(raw) {
    const { size = 4 } = (raw ?? {}) as Record<string, unknown>;
    return SIZES.includes(size as 3) ? { size: size as 3 | 4 | 5 } : null;
  },

  init(config, round) {
    const { size } = config;
    return {
      config,
      h: Array.from({ length: (size + 1) * size }, () => null),
      v: Array.from({ length: size * (size + 1) }, () => null),
      boxes: Array.from({ length: size * size }, () => null),
      scores: [0, 0],
      turn: round % 2 === 0 ? 0 : 1,
      done: false,
      last: null,
    };
  },

  parseMove(raw) {
    const { type, kind, index } = (raw ?? {}) as Record<string, unknown>;
    if (
      type === "line" &&
      (kind === "h" || kind === "v") &&
      typeof index === "number" &&
      Number.isInteger(index) &&
      index >= 0
    ) {
      return { type, kind, index };
    }
    return null;
  },

  applyMove(state, move, seat) {
    if (state.done) {
      return fail("The round is over");
    }
    if (state.turn !== seat) {
      return fail("Not your turn");
    }
    const lines = state[move.kind];
    if (move.index >= lines.length) {
      return fail("No such line");
    }
    if (lines[move.index] !== null) {
      return fail("That line is taken");
    }
    const { size } = state.config;
    const h = [...state.h];
    const v = [...state.v];
    (move.kind === "h" ? h : v)[move.index] = seat;
    const boxes = [...state.boxes];
    const scores: [number, number] = [...state.scores];
    let closed = 0;
    for (const box of boxesBeside(size, move.kind, move.index)) {
      const s = sides(size, box);
      const complete =
        h[s.top] !== null &&
        h[s.bottom] !== null &&
        v[s.left] !== null &&
        v[s.right] !== null;
      if (complete && boxes[box] === null) {
        boxes[box] = seat;
        scores[seat] += 1;
        closed += 1;
      }
    }
    return {
      ok: true,
      state: {
        ...state,
        h,
        v,
        boxes,
        scores,
        last: { kind: move.kind, index: move.index },
        turn: closed > 0 ? seat : otherSeat(seat),
        done: boxes.every((box) => box !== null),
      },
    };
  },

  turn: (state) => (state.done ? null : state.turn),
  waitingOn: () => [],
  outcome(state) {
    if (!state.done) {
      return null;
    }
    const [a, b] = state.scores;
    if (a === b) {
      return { winner: null };
    }
    return { winner: a > b ? 0 : 1 };
  },
  view: (state) => ({ ...state, turnOf: state.done ? null : state.turn }),
};
