import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { playMoves, refusal } from "../test-helpers";
import type { FirstLastState } from "./engine";
import { firstLast } from "./engine";

function fromWord(word: string): FirstLastState {
  return {
    ...firstLast.init(firstLast.defaultConfig, 0, createRng(1)),
    chain: [{ word, by: null }],
  };
}
const say = (text: string) => ({ type: "word", word: text });

describe("firstLast", () => {
  it("needs the last letter of the previous word", () => {
    const state = fromWord("apple");
    expect(refusal(firstLast, state, 0, say("banana"))).toBe('Start with "E"');
    const next = playMoves(firstLast, state, [[0, say("Egg")]]);
    expect(firstLast.view(next, 0, false).needs).toBe("g");
  });

  it("refuses repeats and very short words", () => {
    const state = playMoves(firstLast, fromWord("apple"), [[0, say("eagle")]]);
    expect(refusal(firstLast, state, 1, say("eagle"))).toBe(
      "That word was already used"
    );
    expect(refusal(firstLast, fromWord("apple"), 0, say("ex"))).toBe(
      "Use 3 to 20 letters"
    );
  });

  it("a challenge makes the last word's author lose", () => {
    const state = playMoves(firstLast, fromWord("apple"), [
      [0, say("eqzz")],
      [1, { type: "challenge" }],
    ]);
    expect(firstLast.outcome(state)).toEqual({ winner: 1 });
    expect(
      refusal(firstLast, fromWord("apple"), 0, { type: "challenge" })
    ).toBe("The starting word can't be challenged");
  });

  it("passing loses", () => {
    const state = playMoves(firstLast, fromWord("apple"), [
      [0, { type: "pass" }],
    ]);
    expect(firstLast.outcome(state)).toEqual({ winner: 1 });
  });
});
