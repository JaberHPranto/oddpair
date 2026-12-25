import type { GameEngine, MoveResult, Seat, Turn } from "../engine";
import { otherSeat } from "../engine";

/**
 * Battleship Hearts: each player hides three hearts (3, 2 and 2 cells long)
 * on a 6×6 grid, then they take turns firing at the other's grid. Find
 * every heart cell first to win. Same fairness as Code Breaker: checked
 * when both have fired the same number of shots.
 */

export const GRID = 6;
export const FLEET = [3, 2, 2] as const;

export interface BattleshipState {
  phase: "hide" | "shoot" | "done";
  /** `ships[seat]`: cell lists of each heart that seat hid. */
  ships: [number[][] | null, number[][] | null];
  /** `shots[seat]`: cells seat fired at on the other grid. */
  shots: [number[], number[]];
  turn: Seat;
  winner: Seat | null;
}

export type BattleshipMove =
  | { type: "hide"; ships: number[][] }
  | { type: "shoot"; cell: number };

export interface Shot {
  cell: number;
  hit: boolean;
}

export interface BattleshipView {
  myShips: number[][] | null;
  /** Shots I fired at them, marked. */
  myShots: Shot[];
  phase: BattleshipState["phase"];
  ready: [boolean, boolean];
  /** Their hearts I've fully found, plus all of them once the round ends. */
  revealed: number[][];
  /** Shots they fired at me, marked. */
  theirShots: Shot[];
  turn: Turn;
  winner: Seat | null;
}

function fail(error: string): MoveResult<BattleshipState> {
  return { ok: false, error };
}

/** True when the cells form one straight run in a row or column. */
function isStraight(cells: number[]): boolean {
  const sorted = [...cells].sort((a, b) => a - b);
  const rows = new Set(sorted.map((cell) => Math.floor(cell / GRID)));
  const step = rows.size === 1 ? 1 : GRID;
  if (rows.size !== 1 && new Set(sorted.map((c) => c % GRID)).size !== 1) {
    return false;
  }
  return sorted.every(
    (cell, index) =>
      index === 0 || cell - (sorted[index - 1] as number) === step
  );
}

/** Validates a hidden fleet; returns an error or null. */
export function fleetProblem(ships: number[][]): string | null {
  const lengths = ships.map((ship) => ship.length).sort((a, b) => b - a);
  if (lengths.join() !== [...FLEET].join()) {
    return "Hide one heart of 3 and two of 2";
  }
  const all = ships.flat();
  if (
    all.some(
      (cell) => !Number.isInteger(cell) || cell < 0 || cell >= GRID * GRID
    )
  ) {
    return "Keep every heart on the grid";
  }
  if (new Set(all).size !== all.length) {
    return "Hearts can't overlap";
  }
  return ships.every(isStraight) ? null : "Each heart sits in a straight line";
}

function foundAll(ships: number[][], shots: number[]) {
  return ships.flat().every((cell) => shots.includes(cell));
}

function settle(state: BattleshipState): BattleshipState {
  const [a, b] = state.shots;
  if (a.length !== b.length) {
    return state;
  }
  const done: [boolean, boolean] = [
    foundAll(state.ships[1] ?? [], a),
    foundAll(state.ships[0] ?? [], b),
  ];
  if (!(done[0] || done[1])) {
    return state;
  }
  let winner: Seat | null = null;
  if (done[0] !== done[1]) {
    winner = done[0] ? 0 : 1;
  }
  return { ...state, phase: "done", winner };
}

function marked(shots: number[], ships: number[][] | null): Shot[] {
  const cells = new Set((ships ?? []).flat());
  return shots.map((cell) => ({ cell, hit: cells.has(cell) }));
}

export const battleship: GameEngine<
  Record<string, never>,
  BattleshipState,
  BattleshipMove,
  BattleshipView
> = {
  defaultConfig: {},
  parseConfig: (raw) => (typeof raw === "object" && raw !== null ? {} : null),

  init(_config, round) {
    return {
      phase: "hide",
      ships: [null, null],
      shots: [[], []],
      turn: round % 2 === 0 ? 0 : 1,
      winner: null,
    };
  },

  parseMove(raw) {
    const { type, ships, cell } = (raw ?? {}) as Record<string, unknown>;
    if (
      type === "hide" &&
      Array.isArray(ships) &&
      ships.length <= FLEET.length &&
      ships.every(
        (ship) =>
          Array.isArray(ship) &&
          ship.length <= 5 &&
          ship.every((c) => typeof c === "number")
      )
    ) {
      return { type, ships: ships as number[][] };
    }
    if (
      type === "shoot" &&
      typeof cell === "number" &&
      Number.isInteger(cell) &&
      cell >= 0 &&
      cell < GRID * GRID
    ) {
      return { type, cell };
    }
    return null;
  },

  applyMove(state, move, seat) {
    if (state.phase === "done") {
      return fail("The round is over");
    }
    if (move.type === "hide") {
      if (state.phase !== "hide") {
        return fail("Hearts are already hidden");
      }
      if (state.ships[seat] !== null) {
        return fail("You already hid yours");
      }
      const problem = fleetProblem(move.ships);
      if (problem) {
        return fail(problem);
      }
      const ships: BattleshipState["ships"] = [...state.ships];
      ships[seat] = move.ships.map((ship) => [...ship].sort((a, b) => a - b));
      const ready = ships[0] !== null && ships[1] !== null;
      return {
        ok: true,
        state: { ...state, ships, phase: ready ? "shoot" : "hide" },
      };
    }
    if (state.phase !== "shoot") {
      return fail("Hide your hearts first");
    }
    if (state.turn !== seat) {
      return fail("Not your turn");
    }
    if (state.shots[seat].includes(move.cell)) {
      return fail("You already tried there");
    }
    const shots: BattleshipState["shots"] = [
      [...state.shots[0]],
      [...state.shots[1]],
    ];
    shots[seat].push(move.cell);
    return {
      ok: true,
      state: settle({ ...state, shots, turn: otherSeat(seat) }),
    };
  },

  turn(state) {
    if (state.phase === "hide") {
      return "both";
    }
    return state.phase === "shoot" ? state.turn : null;
  },

  waitingOn(state) {
    return state.phase === "hide"
      ? ([0, 1] as const).filter((seat) => state.ships[seat] === null)
      : [];
  },

  outcome: (state) =>
    state.phase === "done" ? { winner: state.winner } : null,

  view(state, seat, reveal) {
    const me: Seat = seat ?? 0;
    const them = otherSeat(me);
    const theirShips = state.ships[them] ?? [];
    const showAll = seat !== null && (reveal || state.phase === "done");
    const mine = state.shots[me];
    return {
      phase: state.phase,
      turn: battleship.turn(state),
      winner: state.winner,
      ready: [state.ships[0] !== null, state.ships[1] !== null],
      myShips: seat === null ? null : state.ships[me],
      myShots:
        seat === null
          ? []
          : marked(mine, state.phase === "hide" ? null : theirShips),
      theirShots:
        seat === null ? [] : marked(state.shots[them], state.ships[me]),
      revealed:
        seat === null
          ? []
          : theirShips.filter(
              (ship) => showAll || ship.every((cell) => mine.includes(cell))
            ),
    };
  },
};
