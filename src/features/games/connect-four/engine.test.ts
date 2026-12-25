import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { playMoves, refusal } from "../test-helpers";
import { COLUMNS, connectFour, ROWS } from "./engine";

const fresh = (round = 0) => connectFour.init({}, round, createRng(1));
const drops = (columns: number[]) =>
  columns.map((column, index) => [index % 2, { type: "drop", column }]) as [
    0 | 1,
    unknown,
  ][];

describe("connectFour", () => {
  it("stacks discs from the bottom", () => {
    const state = playMoves(connectFour, fresh(), drops([3, 3]));
    expect(state.cells[(ROWS - 1) * COLUMNS + 3]).toBe(0);
    expect(state.cells[(ROWS - 2) * COLUMNS + 3]).toBe(1);
  });

  it("wins with four in a row, across, down and diagonally", () => {
    const across = playMoves(
      connectFour,
      fresh(),
      drops([0, 0, 1, 1, 2, 2, 3])
    );
    expect(connectFour.outcome(across)).toEqual({ winner: 0 });
    expect(across.winLine).toHaveLength(4);

    const down = playMoves(connectFour, fresh(), drops([5, 0, 5, 1, 5, 2, 5]));
    expect(connectFour.outcome(down)).toEqual({ winner: 0 });

    // 0 builds a rising diagonal from (bottom, col 0) to col 3.
    const diagonal = playMoves(
      connectFour,
      fresh(),
      drops([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3])
    );
    expect(connectFour.outcome(diagonal)).toEqual({ winner: 0 });
  });

  it("refuses full columns and out-of-turn drops", () => {
    const full = playMoves(connectFour, fresh(), drops([0, 0, 0, 0, 0, 0]));
    expect(refusal(connectFour, full, 0, { type: "drop", column: 0 })).toBe(
      "That column is full"
    );
    expect(refusal(connectFour, fresh(), 1, { type: "drop", column: 0 })).toBe(
      "Not your turn"
    );
    expect(connectFour.parseMove({ type: "drop", column: 7 })).toBeNull();
  });

  it("is a draw when the grid fills with no line", () => {
    // Column pairs filled in an order that never makes four.
    const order = [0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0];
    const columns = [
      ...order,
      ...order.map((c) => c + 2),
      ...order.map((c) => c + 4),
      6,
      6,
      6,
      6,
      6,
      6,
    ];
    const state = playMoves(connectFour, fresh(), drops(columns));
    expect(connectFour.outcome(state)).toEqual({ winner: null });
  });

  it("swaps who starts each round", () => {
    expect(connectFour.turn(fresh(1))).toBe(1);
  });
});
