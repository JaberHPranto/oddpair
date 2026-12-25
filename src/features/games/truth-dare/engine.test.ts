import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { playMoves, refusal } from "../test-helpers";
import { truthDare } from "./engine";

const fresh = (cards: 6 | 10 | 14 = 6) =>
  truthDare.init({ deck: "sweet", cards }, 0, createRng(3));

describe("truthDare", () => {
  it("draws a card for the player whose turn it is", () => {
    const state = playMoves(truthDare, fresh(), [
      [0, { type: "draw", kind: "truth" }],
    ]);
    expect(state.current?.kind).toBe("truth");
    expect(refusal(truthDare, state, 0, { type: "draw", kind: "dare" })).toBe(
      "Finish this card first"
    );
    expect(refusal(truthDare, state, 1, { type: "done" })).toBe(
      "Not your turn"
    );
  });

  it("passes the turn after done or skip and never repeats a card", () => {
    const moves = Array.from({ length: 6 }, (_, index) => {
      const seat = (index % 2) as 0 | 1;
      return [
        [seat, { type: "draw", kind: "dare" }],
        [seat, { type: index === 2 ? "skip" : "done" }],
      ] as [0 | 1, unknown][];
    }).flat();
    const state = playMoves(truthDare, fresh(6), moves);
    expect(state.done).toBe(true);
    expect(truthDare.outcome(state)).toEqual({ winner: null });
    const texts = state.history.map((card) => card.text);
    expect(new Set(texts).size).toBe(6);
    expect(state.history[2]?.skipped).toBe(true);
  });

  it("keeps the deck order out of the view", () => {
    const view = truthDare.view(fresh(), 0, false);
    expect(view).not.toHaveProperty("truths");
    expect(view.left.truth).toBeGreaterThan(0);
  });
});
