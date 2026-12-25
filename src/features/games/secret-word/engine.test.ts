import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { playMoves, refusal } from "../test-helpers";
import { secretWord } from "./engine";

const started = () =>
  playMoves(
    secretWord,
    secretWord.init(secretWord.defaultConfig, 0, createRng(1)),
    [
      [0, { type: "secret", word: "crane" }],
      [1, { type: "secret", word: "plush" }],
    ]
  );
const guess = (word: string) => ({ type: "guess", word });

describe("secretWord", () => {
  it("marks letters like a word puzzle", () => {
    const state = playMoves(secretWord, started(), [[0, guess("slump")]]);
    expect(state.guesses[0][0]?.marks).toEqual([
      "near",
      "hit",
      "hit",
      "miss",
      "near",
    ]);
  });

  it("hides the other word until the round ends", () => {
    const state = started();
    expect(secretWord.view(state, 0, false).opponentSecret).toBeNull();
    const done = playMoves(secretWord, state, [
      [0, guess("plush")],
      [1, guess("trace")],
    ]);
    expect(secretWord.outcome(done)).toEqual({ winner: 0 });
    expect(secretWord.view(done, 0, false).opponentSecret).toBe("plush");
  });

  it("checks length on secrets and guesses", () => {
    expect(refusal(secretWord, started(), 0, guess("cat"))).toBe(
      "Use exactly 5 letters"
    );
  });

  it("is a draw when nobody cracks it in time", () => {
    const config = { length: 5 as const, maxGuesses: 4 };
    let state = playMoves(
      secretWord,
      secretWord.init(config, 0, createRng(1)),
      [
        [0, { type: "secret", word: "crane" }],
        [1, { type: "secret", word: "plush" }],
      ]
    );
    for (const word of ["mount", "fight", "dowry", "kebab"]) {
      state = playMoves(secretWord, state, [
        [0, guess(word)],
        [1, guess(word)],
      ]);
    }
    expect(secretWord.outcome(state)).toEqual({ winner: null });
  });
});
