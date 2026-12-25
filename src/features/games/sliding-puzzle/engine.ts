import type { GameEngine, MoveResult, Seat } from "../engine";

/**
 * Sliding Puzzle: both get the same shuffled picture and solve their own
 * copy. Fewest moves wins (so it's fair on one phone and when taking turns).
 * Giving up counts as not solving. The shuffle walks random legal moves
 * from the solved board, so every puzzle can be solved.
 */

const PICTURES = ["highfive", "faceoff", "cozy"] as const;
export type Picture = (typeof PICTURES)[number];

export interface SlidingConfig {
  picture: Picture;
  size: 3 | 4;
}

interface SlidingSide {
  /** `tiles[position]` = tile number; 0 is the gap. Solved: 1…n, then 0. */
  moves: number;
  solved: boolean;
  stopped: boolean;
  tiles: number[];
}

export interface SlidingState {
  config: SlidingConfig;
  sides: [SlidingSide, SlidingSide];
}

export type SlidingMove = { type: "slide"; tile: number } | { type: "giveUp" };

export interface SlidingView {
  config: SlidingConfig;
  done: boolean;
  mine: SlidingSide | null;
  /** Their progress: moves only, until the end. */
  theirs: { moves: number; solved: boolean; stopped: boolean };
}

const SIZES = [3, 4] as const;

function fail(error: string): MoveResult<SlidingState> {
  return { ok: false, error };
}

function solvedTiles(size: number) {
  const count = size * size;
  return Array.from({ length: count }, (_, index) =>
    index === count - 1 ? 0 : index + 1
  );
}

export function isSolved(tiles: number[]) {
  return tiles.every(
    (tile, index) => tile === (index === tiles.length - 1 ? 0 : index + 1)
  );
}

function neighbours(position: number, size: number) {
  const row = Math.floor(position / size);
  const column = position % size;
  const result: number[] = [];
  if (row > 0) {
    result.push(position - size);
  }
  if (row < size - 1) {
    result.push(position + size);
  }
  if (column > 0) {
    result.push(position - 1);
  }
  if (column < size - 1) {
    result.push(position + 1);
  }
  return result;
}

/** Swaps `tile` into the gap if they touch; null otherwise. */
export function slide(tiles: number[], tile: number, size: number) {
  const from = tiles.indexOf(tile);
  const gap = tiles.indexOf(0);
  if (from === -1 || tile === 0 || !neighbours(gap, size).includes(from)) {
    return null;
  }
  const next = [...tiles];
  next[gap] = tile;
  next[from] = 0;
  return next;
}

const finishedSide = (side: SlidingSide) => side.solved || side.stopped;
const isDone = (state: SlidingState) =>
  finishedSide(state.sides[0]) && finishedSide(state.sides[1]);

export const slidingPuzzle: GameEngine<
  SlidingConfig,
  SlidingState,
  SlidingMove,
  SlidingView
> = {
  defaultConfig: { size: 3, picture: "highfive" },

  parseConfig(raw) {
    const { size = 3, picture = "highfive" } = (raw ?? {}) as Record<
      string,
      unknown
    >;
    if (!(SIZES.includes(size as 3) && PICTURES.includes(picture as Picture))) {
      return null;
    }
    return { size: size as 3 | 4, picture: picture as Picture };
  },

  init(config, _round, rng) {
    const { size } = config;
    let tiles = solvedTiles(size);
    let previous = -1;
    const steps = size === 3 ? 60 : 140;
    for (let step = 0; step < steps; step += 1) {
      const gap = tiles.indexOf(0);
      const last = previous;
      // Never undo the last step, so the walk actually mixes.
      const options = neighbours(gap, size).filter((p) => p !== last);
      const pick = options[rng.int(0, options.length - 1)] as number;
      tiles = slide(tiles, tiles[pick] as number, size) ?? tiles;
      previous = gap;
    }
    if (isSolved(tiles)) {
      tiles =
        slide(
          tiles,
          tiles[neighbours(tiles.indexOf(0), size)[0] as number] as number,
          size
        ) ?? tiles;
    }
    const side = (): SlidingSide => ({
      tiles: [...tiles],
      moves: 0,
      solved: false,
      stopped: false,
    });
    return { config, sides: [side(), side()] };
  },

  parseMove(raw) {
    const { type, tile } = (raw ?? {}) as Record<string, unknown>;
    if (
      type === "slide" &&
      typeof tile === "number" &&
      Number.isInteger(tile) &&
      tile > 0 &&
      tile < 16
    ) {
      return { type, tile };
    }
    return type === "giveUp" ? { type } : null;
  },

  applyMove(state, move, seat) {
    const side = state.sides[seat];
    if (finishedSide(side)) {
      return fail(side.solved ? "You solved it!" : "You stopped");
    }
    const sides: [SlidingSide, SlidingSide] = [...state.sides];
    if (move.type === "giveUp") {
      sides[seat] = { ...side, stopped: true };
      return { ok: true, state: { ...state, sides } };
    }
    const tiles = slide(side.tiles, move.tile, state.config.size);
    if (!tiles) {
      return fail("That tile can't move");
    }
    sides[seat] = {
      tiles,
      moves: side.moves + 1,
      solved: isSolved(tiles),
      stopped: false,
    };
    return { ok: true, state: { ...state, sides } };
  },

  turn: (state) => (isDone(state) ? null : "both"),
  waitingOn: (state) =>
    isDone(state)
      ? []
      : ([0, 1] as const).filter((seat) => !finishedSide(state.sides[seat])),
  outcome(state) {
    if (!isDone(state)) {
      return null;
    }
    const [a, b] = state.sides;
    if (a.solved !== b.solved) {
      return { winner: a.solved ? 0 : 1 };
    }
    if (!a.solved || a.moves === b.moves) {
      return { winner: null };
    }
    return { winner: a.moves < b.moves ? 0 : 1 };
  },
  view(state, seat) {
    const them = state.sides[seat === 1 ? 0 : 1];
    return {
      config: state.config,
      done: isDone(state),
      mine: seat === null ? null : state.sides[seat as Seat],
      theirs: { moves: them.moves, solved: them.solved, stopped: them.stopped },
    };
  },
};
