import { describe, expect, it } from "vitest";
import type { Seat } from "../engine";
import { createRng } from "../rng";
import type { CodeBreakerState } from "./engine";
import { codeBreaker, markGuess } from "./engine";

const rng = createRng(1);
const config = codeBreaker.defaultConfig;

function play(
  state: CodeBreakerState,
  seat: Seat,
  type: "secret" | "guess",
  code: string
) {
  const result = codeBreaker.applyMove(state, { type, code }, seat, rng);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.state;
}

function started(round = 0) {
  let state = codeBreaker.init(config, round, rng);
  state = play(state, 0, "secret", "1234");
  return play(state, 1, "secret", "5678");
}

describe("markGuess", () => {
  it("marks hits, nears and misses per digit", () => {
    expect(markGuess("1234", "1243")).toEqual(["hit", "hit", "near", "near"]);
    expect(markGuess("1234", "5678")).toEqual(["miss", "miss", "miss", "miss"]);
  });

  it("does not over-count repeated digits", () => {
    expect(markGuess("1123", "1111")).toEqual(["hit", "hit", "miss", "miss"]);
    expect(markGuess("1203", "3111")).toEqual(["near", "near", "miss", "miss"]);
  });
});

describe("codeBreaker", () => {
  it("waits for both secrets, then the starter guesses first", () => {
    let state = codeBreaker.init(config, 0, rng);
    expect(codeBreaker.turn(state)).toBe("both");
    state = play(state, 1, "secret", "5678");
    expect(codeBreaker.waitingOn(state)).toEqual([0]);
    state = play(state, 0, "secret", "1234");
    expect(codeBreaker.turn(state)).toBe(0);
  });

  it("swaps the starter every round", () => {
    expect(codeBreaker.turn(started(1))).toBe(1);
  });

  it("rejects bad codes, repeats and out-of-turn guesses", () => {
    const state = codeBreaker.init(config, 0, rng);
    expect(
      codeBreaker.applyMove(state, { type: "secret", code: "12a4" }, 0, rng).ok
    ).toBe(false);
    expect(
      codeBreaker.applyMove(state, { type: "secret", code: "1123" }, 0, rng).ok
    ).toBe(false);
    expect(
      codeBreaker.applyMove(started(), { type: "guess", code: "1234" }, 1, rng)
        .ok
    ).toBe(false);
  });

  it("gives the second player a reply before declaring a winner", () => {
    let state = play(started(), 0, "guess", "5678");
    expect(codeBreaker.outcome(state)).toBeNull();
    state = play(state, 1, "guess", "9012");
    expect(codeBreaker.outcome(state)).toEqual({ winner: 0 });
  });

  it("is a draw when both crack it in the same round", () => {
    let state = play(started(), 0, "guess", "5678");
    state = play(state, 1, "guess", "1234");
    expect(codeBreaker.outcome(state)).toEqual({ winner: null });
  });

  it("is a draw when nobody cracks it in time", () => {
    let state = codeBreaker.init({ ...config, maxGuesses: 3 }, 0, rng);
    state = play(play(state, 0, "secret", "1234"), 1, "secret", "5678");
    for (let index = 0; index < 3; index += 1) {
      state = play(play(state, 0, "guess", "9012"), 1, "guess", "9087");
    }
    expect(codeBreaker.outcome(state)).toEqual({ winner: null });
  });

  it("hides the opponent's secret until the round ends", () => {
    const state = started();
    expect(codeBreaker.view(state, 0, false)).toMatchObject({
      mySecret: "1234",
      opponentSecret: null,
    });
    expect(codeBreaker.view(state, null, false).mySecret).toBeNull();
    const done = play(play(state, 0, "guess", "5678"), 1, "guess", "9012");
    expect(codeBreaker.view(done, 0, false).opponentSecret).toBe("5678");
  });

  it("validates config and moves from untrusted input", () => {
    expect(
      codeBreaker.parseConfig({ digits: 6, allowRepeats: false })
    ).toBeNull();
    expect(codeBreaker.parseConfig({ digits: 3, allowRepeats: true })).toEqual({
      digits: 3,
      allowRepeats: true,
      maxGuesses: 10,
    });
    expect(codeBreaker.parseMove({ type: "cheat", code: "1" })).toBeNull();
  });
});
