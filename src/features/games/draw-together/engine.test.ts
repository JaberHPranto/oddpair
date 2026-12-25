import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { playMoves, refusal } from "../test-helpers";
import { drawTogether } from "./engine";

const fresh = () => drawTogether.init({}, 0, createRng(2));
const stroke = (x: number) => ({
  type: "stroke",
  stroke: { points: [x, x, x + 5, x + 5], color: 1, width: 0 },
});

describe("drawTogether", () => {
  it("both draw at once and finish together", () => {
    let state = playMoves(drawTogether, fresh(), [
      [0, stroke(1)],
      [1, stroke(2)],
      [0, { type: "finish" }],
    ]);
    expect(drawTogether.waitingOn(state)).toEqual([1]);
    state = playMoves(drawTogether, state, [[1, { type: "finish" }]]);
    expect(drawTogether.outcome(state)).toEqual({ winner: null });
    expect(state.strokes).toHaveLength(2);
  });

  it("drawing again un-finishes you", () => {
    const state = playMoves(drawTogether, fresh(), [
      [0, { type: "finish" }],
      [0, stroke(3)],
    ]);
    expect(state.finished).toEqual([false, false]);
  });

  it("undo removes only your own latest stroke", () => {
    const state = playMoves(drawTogether, fresh(), [
      [0, stroke(1)],
      [1, stroke(2)],
      [0, { type: "undo" }],
    ]);
    expect(state.strokes.map((s) => s.by)).toEqual([1]);
    expect(refusal(drawTogether, state, 0, { type: "undo" })).toBe(
      "Nothing of yours to undo"
    );
  });
});
