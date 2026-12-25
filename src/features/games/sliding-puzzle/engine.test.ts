import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { playMoves, refusal } from "../test-helpers";
import type { SlidingState } from "./engine";
import { isSolved, slide, slidingPuzzle } from "./engine";

const fresh = (size: 3 | 4 = 3) =>
  slidingPuzzle.init({ size, picture: "cozy" }, 0, createRng(11));

/** A board one move from solved: the 8 sits where the gap should be. */
function nearlySolved(): SlidingState {
  const tiles = [1, 2, 3, 4, 5, 6, 7, 0, 8];
  const side = { tiles, moves: 0, solved: false, stopped: false };
  return {
    config: { size: 3, picture: "cozy" },
    sides: [{ ...side }, { ...side, tiles: [...tiles] }],
  };
}

describe("slidingPuzzle", () => {
  it("deals the same shuffled, unsolved board to both", () => {
    const state = fresh();
    expect(state.sides[0].tiles).toEqual(state.sides[1].tiles);
    expect(isSolved(state.sides[0].tiles)).toBe(false);
    expect([...state.sides[0].tiles].sort((a, b) => a - b)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8,
    ]);
  });

  it("only slides tiles next to the gap", () => {
    expect(slide([1, 2, 3, 4, 5, 6, 7, 0, 8], 8, 3)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 0,
    ]);
    expect(slide([1, 2, 3, 4, 5, 6, 7, 0, 8], 1, 3)).toBeNull();
  });

  it("fewest moves wins once both are finished", () => {
    let state = playMoves(slidingPuzzle, nearlySolved(), [
      [0, { type: "slide", tile: 8 }],
    ]);
    expect(state.sides[0].solved).toBe(true);
    expect(slidingPuzzle.outcome(state)).toBeNull();
    state = playMoves(slidingPuzzle, state, [
      [1, { type: "slide", tile: 7 }],
      [1, { type: "slide", tile: 7 }],
      [1, { type: "slide", tile: 8 }],
    ]);
    expect(slidingPuzzle.outcome(state)).toEqual({ winner: 0 });
  });

  it("solving beats giving up", () => {
    const state = playMoves(slidingPuzzle, nearlySolved(), [
      [1, { type: "giveUp" }],
      [0, { type: "slide", tile: 8 }],
    ]);
    expect(slidingPuzzle.outcome(state)).toEqual({ winner: 0 });
    expect(refusal(slidingPuzzle, state, 0, { type: "slide", tile: 6 })).toBe(
      "You solved it!"
    );
  });

  it("hides their tiles, shows their move count", () => {
    const view = slidingPuzzle.view(fresh(4), 0, false);
    expect(view.theirs).toEqual({ moves: 0, solved: false, stopped: false });
    expect(view.mine?.tiles).toHaveLength(16);
  });
});
