import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { playMoves } from "../test-helpers";
import { FALSE_START, speedTap } from "./engine";

const fresh = (rounds: 3 | 5 | 7 = 3) =>
  speedTap.init({ rounds }, 0, createRng(7));
const tap = (ms: number) => ({ type: "tap", ms });

describe("speedTap", () => {
  it("both tap, then the faster one scores", () => {
    const state = playMoves(speedTap, fresh(), [
      [0, tap(320)],
      [1, tap(280)],
    ]);
    expect(state.scores).toEqual([0, 1]);
    expect(state.round).toBe(1);
  });

  it("treats very fast taps as false starts, which always lose", () => {
    const state = playMoves(speedTap, fresh(), [
      [0, tap(40)],
      [1, tap(900)],
    ]);
    expect(state.times[0]).toEqual([FALSE_START, 900]);
    expect(state.scores).toEqual([0, 1]);
  });

  it("hides the other tap until both are in", () => {
    const state = playMoves(speedTap, fresh(), [[0, tap(300)]]);
    expect(speedTap.view(state, 0, false).finished).toEqual([]);
    expect(speedTap.view(state, 0, false).mine).toBe(300);
    expect(speedTap.waitingOn(state)).toEqual([1]);
  });

  it("ends after the last round; most rounds wins", () => {
    const state = playMoves(speedTap, fresh(3), [
      [0, tap(250)],
      [1, tap(300)],
      [0, tap(250)],
      [1, tap(300)],
      [0, tap(400)],
      [1, tap(300)],
    ]);
    expect(speedTap.outcome(state)).toEqual({ winner: 0 });
  });

  it("uses the same green delay on both phones", () => {
    const a = fresh();
    const b = speedTap.init({ rounds: 3 }, 0, createRng(7));
    expect(a.delays).toEqual(b.delays);
    expect(a.delays.every((d) => d >= 1500 && d <= 4500)).toBe(true);
  });
});
