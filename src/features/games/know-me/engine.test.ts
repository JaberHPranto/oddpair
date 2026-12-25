import { describe, expect, it } from "vitest";
import type { Seat } from "../engine";
import { createRng } from "../rng";
import type { KnowMeMove, KnowMeState } from "./engine";
import { knowMe } from "./engine";

const rng = createRng(5);

function play(state: KnowMeState, seat: Seat, move: KnowMeMove) {
  const result = knowMe.applyMove(state, move, seat, rng);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.state;
}

describe("knowMe", () => {
  it("answers, then guesses, then scores right guesses", () => {
    let state = knowMe.init({ pack: "classic", count: 5 }, 0, rng);
    state = play(state, 0, { type: "answers", picks: [0, 1, 2, 3, 0] });
    expect(knowMe.view(state, 1, false).theirAnswers).toBeNull();
    state = play(state, 1, { type: "answers", picks: [1, 1, 1, 1, 1] });
    expect(state.phase).toBe("guess");
    state = play(state, 0, { type: "guesses", picks: [1, 1, 1, 0, 0] }); // 3 right
    expect(knowMe.view(state, 1, false).theirAnswers).toBeNull();
    state = play(state, 1, { type: "guesses", picks: [0, 1, 0, 0, 0] }); // 3 right
    expect(knowMe.outcome(state)).toEqual({ winner: null });
    expect(knowMe.view(state, 0, false).scores).toEqual([3, 3]);
  });

  it("needs an answer for every question, once", () => {
    const state = knowMe.init({ pack: "couple", count: 5 }, 0, rng);
    expect(
      knowMe.applyMove(state, { type: "answers", picks: [0] }, 0, rng).ok
    ).toBe(false);
    expect(
      knowMe.applyMove(
        state,
        { type: "guesses", picks: [0, 0, 0, 0, 0] },
        0,
        rng
      ).ok
    ).toBe(false);
    const once = play(state, 0, { type: "answers", picks: [0, 0, 0, 0, 0] });
    expect(
      knowMe.applyMove(
        once,
        { type: "answers", picks: [0, 0, 0, 0, 0] },
        0,
        rng
      ).ok
    ).toBe(false);
  });
});
