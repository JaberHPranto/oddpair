import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { playMoves, refusal } from "../test-helpers";
import { battleship, fleetProblem } from "./engine";

// Row-major 6×6: cell = row * 6 + column.
const FLEET_A = [
  [0, 1, 2],
  [12, 18],
  [34, 35],
];
const FLEET_B = [
  [5, 11, 17],
  [24, 25],
  [30, 31],
];
const hidden = () =>
  playMoves(battleship, battleship.init({}, 0, createRng(1)), [
    [0, { type: "hide", ships: FLEET_A }],
    [1, { type: "hide", ships: FLEET_B }],
  ]);
const shoot = (cell: number) => ({ type: "shoot", cell });

describe("fleetProblem", () => {
  it("accepts a straight, separate 3-2-2 fleet", () => {
    expect(fleetProblem(FLEET_A)).toBeNull();
  });

  it("refuses bends, overlaps, wraps and wrong sizes", () => {
    expect(
      fleetProblem([
        [0, 1, 7],
        [12, 18],
        [34, 35],
      ])
    ).toBe("Each heart sits in a straight line");
    expect(
      fleetProblem([
        [0, 1, 2],
        [2, 8],
        [34, 35],
      ])
    ).toBe("Hearts can't overlap");
    // 5 → 6 wraps from the end of row 0 to the start of row 1.
    expect(
      fleetProblem([
        [4, 5, 6],
        [12, 18],
        [34, 35],
      ])
    ).toBe("Each heart sits in a straight line");
    expect(
      fleetProblem([
        [0, 1],
        [12, 18],
        [34, 35],
      ])
    ).toBe("Hide one heart of 3 and two of 2");
  });
});

describe("battleship", () => {
  it("marks hits and misses and hides unfound hearts", () => {
    const state = playMoves(battleship, hidden(), [
      [0, shoot(24)],
      [1, shoot(3)],
    ]);
    const view = battleship.view(state, 0, false);
    expect(view.myShots).toEqual([{ cell: 24, hit: true }]);
    expect(view.theirShots).toEqual([{ cell: 3, hit: false }]);
    expect(view.revealed).toEqual([]);
  });

  it("reveals a heart once every cell is hit", () => {
    const state = playMoves(battleship, hidden(), [
      [0, shoot(24)],
      [1, shoot(3)],
      [0, shoot(25)],
    ]);
    expect(battleship.view(state, 0, false).revealed).toEqual([[24, 25]]);
  });

  it("refuses repeat shots", () => {
    const state = playMoves(battleship, hidden(), [
      [0, shoot(24)],
      [1, shoot(3)],
    ]);
    expect(refusal(battleship, state, 0, shoot(24))).toBe(
      "You already tried there"
    );
  });

  it("wins after finding all seven cells, once the other replies", () => {
    const targets = FLEET_B.flat();
    const misses = [3, 4, 9, 10, 15, 16, 21];
    let state = hidden();
    const outcomes: unknown[] = [];
    targets.forEach((cell, index) => {
      state = playMoves(battleship, state, [[0, shoot(cell)]]);
      outcomes.push(battleship.outcome(state));
      state = playMoves(battleship, state, [
        [1, shoot(misses[index] as number)],
      ]);
    });
    // Never decided straight after seat 0's shot: seat 1 always replies.
    expect(outcomes.every((outcome) => outcome === null)).toBe(true);
    expect(battleship.outcome(state)).toEqual({ winner: 0 });
    expect(battleship.view(state, 0, false).revealed).toHaveLength(3);
  });
});
