import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { playMoves, refusal } from "../test-helpers";
import { dotsBoxes } from "./engine";

const fresh = (size: 3 | 4 | 5 = 3) =>
  dotsBoxes.init({ size }, 0, createRng(1));
const line = (kind: "h" | "v", index: number) => ({
  type: "line",
  kind,
  index,
});

describe("dotsBoxes", () => {
  it("passes the turn when no box closes", () => {
    const state = playMoves(dotsBoxes, fresh(), [[0, line("h", 0)]]);
    expect(dotsBoxes.turn(state)).toBe(1);
  });

  it("gives the box and another turn to whoever closes it", () => {
    // Box 0 of a 3×3 grid: h0 (top), h3 (bottom), v0 (left), v1 (right).
    const state = playMoves(dotsBoxes, fresh(), [
      [0, line("h", 0)],
      [1, line("h", 3)],
      [0, line("v", 0)],
      [1, line("v", 1)],
    ]);
    expect(state.boxes[0]).toBe(1);
    expect(state.scores).toEqual([0, 1]);
    expect(dotsBoxes.turn(state)).toBe(1);
  });

  it("refuses taken lines and lines off the grid", () => {
    const state = playMoves(dotsBoxes, fresh(), [[0, line("h", 0)]]);
    expect(refusal(dotsBoxes, state, 1, line("h", 0))).toBe(
      "That line is taken"
    );
    expect(refusal(dotsBoxes, state, 1, line("v", 99))).toBe("No such line");
  });

  it("ends when every box is taken and scores decide", () => {
    let state = fresh(3);
    let seat: 0 | 1 = 0;
    const lines = [
      ...state.h.map((_, index) => line("h", index)),
      ...state.v.map((_, index) => line("v", index)),
    ];
    for (const move of lines) {
      state = playMoves(dotsBoxes, state, [[seat, move]]);
      seat = dotsBoxes.turn(state) as 0 | 1;
      if (state.done) {
        break;
      }
    }
    expect(state.done).toBe(true);
    expect(state.scores[0] + state.scores[1]).toBe(9);
    expect(dotsBoxes.outcome(state)?.winner).toBe(
      state.scores[0] > state.scores[1] ? 0 : 1
    );
  });

  it("only accepts the listed grid sizes", () => {
    expect(dotsBoxes.parseConfig({ size: 6 })).toBeNull();
    expect(dotsBoxes.parseConfig({})).toEqual({ size: 4 });
  });
});
