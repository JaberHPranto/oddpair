import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { playMoves, refusal } from "../test-helpers";
import { doodleGuess, sameWord } from "./engine";

const fresh = (round = 0) =>
  doodleGuess.init({ tries: 3 }, round, createRng(5));
const stroke = {
  type: "stroke",
  stroke: { points: [0, 0, 10, 10], color: 0, width: 1 },
};

describe("doodleGuess", () => {
  it("shows the word only to the drawer", () => {
    const state = fresh();
    expect(doodleGuess.view(state, 0, false).word).toBe(state.word);
    expect(doodleGuess.view(state, 1, false).word).toBeNull();
  });

  it("needs a drawing before the guesser can guess", () => {
    expect(refusal(doodleGuess, fresh(), 0, { type: "ready" })).toBe(
      "Draw something first"
    );
    const drawn = playMoves(doodleGuess, fresh(), [
      [0, stroke],
      [0, { type: "ready" }],
    ]);
    expect(doodleGuess.turn(drawn)).toBe(1);
  });

  it("a right guess ends the round, matching loosely", () => {
    const state = fresh();
    const done = playMoves(doodleGuess, state, [
      [0, stroke],
      [0, { type: "ready" }],
      [1, { type: "guess", text: ` ${state.word.toUpperCase()}! ` }],
    ]);
    expect(done.guessed).toBe(true);
    expect(doodleGuess.outcome(done)).toEqual({ winner: null });
    expect(sameWord("Ice-cream", "ice cream")).toBe(true);
  });

  it("a wrong guess hands the pen back; tries run out", () => {
    let state = playMoves(doodleGuess, fresh(), [
      [0, stroke],
      [0, { type: "ready" }],
      [1, { type: "guess", text: "zzz" }],
    ]);
    expect(doodleGuess.turn(state)).toBe(0);
    state = playMoves(doodleGuess, state, [
      [0, { type: "ready" }],
      [1, { type: "guess", text: "yyy" }],
      [0, { type: "ready" }],
      [1, { type: "guess", text: "xxx" }],
    ]);
    expect(state.phase).toBe("done");
    expect(state.guessed).toBe(false);
  });

  it("undo only reaches strokes since the last hand-over", () => {
    const state = playMoves(doodleGuess, fresh(), [
      [0, stroke],
      [0, { type: "ready" }],
      [1, { type: "guess", text: "zzz" }],
    ]);
    expect(refusal(doodleGuess, state, 0, { type: "undo" })).toBe(
      "Nothing to undo"
    );
  });

  it("rejects strokes off the canvas", () => {
    expect(
      doodleGuess.parseMove({
        type: "stroke",
        stroke: { points: [0, 0, 2000, 5], color: 0, width: 1 },
      })
    ).toBeNull();
  });

  it("swaps the drawer each round", () => {
    expect(doodleGuess.turn(fresh(1))).toBe(1);
  });
});
