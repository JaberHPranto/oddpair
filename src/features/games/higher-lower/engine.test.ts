import { describe, expect, it } from "vitest";
import type { Seat } from "../engine";
import { createRng } from "../rng";
import type { HigherLowerState } from "./engine";
import { higherLower, rangeFor } from "./engine";

const rng = createRng(1);

function play(
  state: HigherLowerState,
  seat: Seat,
  type: "secret" | "guess",
  value: number
) {
  const result = higherLower.applyMove(state, { type, value }, seat, rng);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.state;
}

function started() {
  const state = higherLower.init({ max: 100 }, 0, rng);
  return play(play(state, 0, "secret", 42), 1, "secret", 7);
}

describe("higherLower", () => {
  it("gives hints and narrows the range", () => {
    const state = play(started(), 0, "guess", 50);
    expect(state.guesses[0][0]).toEqual({ value: 50, hint: "lower" });
    expect(rangeFor(state.guesses[0], 100)).toEqual([1, 49]);
  });

  it("fewest guesses wins, after the second player's reply", () => {
    let state = play(started(), 0, "guess", 7);
    expect(higherLower.outcome(state)).toBeNull();
    state = play(state, 1, "guess", 50);
    // Seat 0 is done, so seat 1 keeps guessing.
    expect(higherLower.turn(state)).toBe(1);
    state = play(state, 1, "guess", 42);
    expect(higherLower.outcome(state)).toEqual({ winner: 0 });
  });

  it("is a draw on equal guesses", () => {
    let state = play(started(), 0, "guess", 7);
    state = play(state, 1, "guess", 42);
    expect(higherLower.outcome(state)).toEqual({ winner: null });
  });

  it("rejects out-of-range numbers and hides secrets", () => {
    const state = higherLower.init({ max: 50 }, 0, rng);
    expect(
      higherLower.applyMove(state, { type: "secret", value: 51 }, 0, rng).ok
    ).toBe(false);
    expect(higherLower.view(started(), 1, false)).toMatchObject({
      mySecret: 7,
      opponentSecret: null,
    });
  });
});
