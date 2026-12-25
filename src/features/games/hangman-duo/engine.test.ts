import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { playMoves, refusal } from "../test-helpers";
import { hangmanDuo } from "./engine";

const started = (lives: 5 | 6 | 8 = 6) =>
  playMoves(hangmanDuo, hangmanDuo.init({ lives }, 0, createRng(1)), [
    [0, { type: "secret", word: "foxes" }],
    [1, { type: "secret", word: "bunny" }],
  ]);
const letter = (l: string) => ({ type: "letter", letter: l });

describe("hangmanDuo", () => {
  it("checks hidden words", () => {
    const state = hangmanDuo.init({ lives: 6 }, 0, createRng(1));
    expect(refusal(hangmanDuo, state, 0, { type: "secret", word: "hi" })).toBe(
      "Use 4 to 12 letters"
    );
    expect(
      refusal(hangmanDuo, state, 0, { type: "secret", word: "two words" })
    ).toBe("Letters only, one word");
  });

  it("uncovers letters and only shows the other word's pattern", () => {
    const state = playMoves(hangmanDuo, started(), [[0, letter("n")]]);
    const view = hangmanDuo.view(state, 0, false);
    expect(view.mine.pattern).toEqual([null, null, "n", "n", null]);
    expect(view.mySecret).toBe("foxes");
    expect(hangmanDuo.view(state, 1, false).theirs.pattern).toEqual([
      null,
      null,
      "n",
      "n",
      null,
    ]);
  });

  it("lets the second player reply before a solve wins", () => {
    let state = playMoves(hangmanDuo, started(), [
      [0, { type: "solve", word: "bunny" }],
    ]);
    expect(hangmanDuo.outcome(state)).toBeNull();
    state = playMoves(hangmanDuo, state, [[1, letter("z")]]);
    expect(hangmanDuo.outcome(state)).toEqual({ winner: 0 });
  });

  it("is a draw when both solve in the same round", () => {
    const state = playMoves(hangmanDuo, started(), [
      [0, { type: "solve", word: "bunny" }],
      [1, { type: "solve", word: "FOXES" }],
    ]);
    expect(hangmanDuo.outcome(state)).toEqual({ winner: null });
  });

  it("loses when lives run out", () => {
    const misses = ["a", "c", "d", "e", "g"];
    const moves = misses.flatMap(
      (l) =>
        [
          [0, letter(l)],
          [1, letter("q")],
        ] as const
    );
    // Seat 1 repeats "q" after the first try, so give them other letters.
    const fixed = moves.map(([seat, move], index) =>
      seat === 1
        ? ([1, letter("ostuv"[Math.floor(index / 2)] as string)] as const)
        : ([seat, move] as const)
    );
    const state = playMoves(hangmanDuo, started(5), fixed as never);
    expect(hangmanDuo.outcome(state)).toEqual({ winner: 1 });
  });

  it("refuses repeated letters", () => {
    const state = playMoves(hangmanDuo, started(), [
      [0, letter("b")],
      [1, letter("f")],
    ]);
    expect(refusal(hangmanDuo, state, 0, letter("b"))).toBe(
      "You already tried that letter"
    );
  });
});
