import type { GameEngine, MoveResult, Seat } from "../engine";
import { otherSeat } from "../engine";

/**
 * Connect Four: drop discs into a 7×6 grid; four in a row (any direction)
 * wins. A full grid is a draw. The first player swaps every round.
 */

export const COLUMNS = 7;
export const ROWS = 6;

export type Cell = Seat | null;

export interface ConnectFourState {
  /** Row-major from the top: `cells[row * COLUMNS + column]`. */
  cells: Cell[];
  done: boolean;
  lastDrop: number | null;
  turn: Seat;
  winLine: number[] | null;
  winner: Seat | null;
}

export interface ConnectFourMove {
  column: number;
  type: "drop";
}

export type ConnectFourView = ConnectFourState & { turnOf: Seat | null };

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
] as const;

function at(cells: Cell[], row: number, column: number): Cell | undefined {
  if (row < 0 || row >= ROWS || column < 0 || column >= COLUMNS) {
    return undefined;
  }
  return cells[row * COLUMNS + column];
}

/** The four (or more) cells in a row through `index`, if any. */
function lineThrough(cells: Cell[], index: number): number[] | null {
  const owner = cells[index];
  if (owner === null || owner === undefined) {
    return null;
  }
  const row = Math.floor(index / COLUMNS);
  const column = index % COLUMNS;
  for (const [dr, dc] of DIRECTIONS) {
    const line = [index];
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = column + dc * sign;
      while (at(cells, r, c) === owner) {
        line.push(r * COLUMNS + c);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (line.length >= 4) {
      return line.sort((a, b) => a - b);
    }
  }
  return null;
}

function fail(error: string): MoveResult<ConnectFourState> {
  return { ok: false, error };
}

export const connectFour: GameEngine<
  Record<string, never>,
  ConnectFourState,
  ConnectFourMove,
  ConnectFourView
> = {
  defaultConfig: {},
  parseConfig: (raw) => (typeof raw === "object" && raw !== null ? {} : null),

  init(_config, round) {
    return {
      cells: Array.from({ length: COLUMNS * ROWS }, () => null),
      turn: round % 2 === 0 ? 0 : 1,
      done: false,
      winner: null,
      winLine: null,
      lastDrop: null,
    };
  },

  parseMove(raw) {
    const { type, column } = (raw ?? {}) as Record<string, unknown>;
    if (
      type === "drop" &&
      typeof column === "number" &&
      Number.isInteger(column) &&
      column >= 0 &&
      column < COLUMNS
    ) {
      return { type, column };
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
    let row = ROWS - 1;
    while (row >= 0 && state.cells[row * COLUMNS + move.column] !== null) {
      row -= 1;
    }
    if (row < 0) {
      return fail("That column is full");
    }
    const index = row * COLUMNS + move.column;
    const cells = [...state.cells];
    cells[index] = seat;
    const winLine = lineThrough(cells, index);
    const full = cells.every((cell) => cell !== null);
    return {
      ok: true,
      state: {
        cells,
        lastDrop: index,
        turn: otherSeat(seat),
        winLine,
        winner: winLine ? seat : null,
        done: winLine !== null || full,
      },
    };
  },

  turn: (state) => (state.done ? null : state.turn),
  waitingOn: () => [],
  outcome: (state) => (state.done ? { winner: state.winner } : null),
  view: (state) => ({ ...state, turnOf: state.done ? null : state.turn }),
};
