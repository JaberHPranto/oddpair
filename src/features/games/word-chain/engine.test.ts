import { describe, expect, it } from "vitest";
import type { Seat } from "../engine";
import { createRng } from "../rng";
import { BUNDLED_COMPOUNDS } from "./compounds";
import type { WordChainMove, WordChainState } from "./engine";
import { wordChain } from "./engine";

const rng = createRng(3);

function play(state: WordChainState, seat: Seat, move: WordChainMove) {
  const result = wordChain.applyMove(state, move, seat, rng);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.state;
}

function fromFront(): WordChainState {
  const state = wordChain.init(wordChain.defaultConfig, 0, rng);
  return { ...state, chain: [{ word: "front", by: null, checked: true }] };
}

describe("wordChain", () => {
  it("has a decent bundled list with no broken entries", () => {
    expect(BUNDLED_COMPOUNDS.length).toBeGreaterThan(300);
    for (const pair of BUNDLED_COMPOUNDS) {
      expect(pair.split(" ")).toHaveLength(2);
    }
  });

  it("accepts known pairs straight away", () => {
    const state = play(fromFront(), 0, { type: "word", word: "Door" });
    expect(state.chain.at(-1)).toEqual({ word: "door", by: 0, checked: true });
    expect(wordChain.turn(state)).toBe(1);
  });

  it("sends unknown pairs to the other player to judge", () => {
    let state = play(fromFront(), 0, { type: "word", word: "porch" });
    expect(state.pending).toEqual({ word: "porch", by: 0 });
    state = play(state, 1, { type: "accept" });
    expect(state.chain.at(-1)).toMatchObject({ word: "porch", checked: false });
    expect(wordChain.turn(state)).toBe(1);
  });

  it("a challenged word or a pass loses the round", () => {
    const challenged = play(
      play(fromFront(), 0, { type: "word", word: "zebra" }),
      1,
      { type: "challenge" }
    );
    expect(wordChain.outcome(challenged)).toEqual({ winner: 1 });
    const passed = play(fromFront(), 0, { type: "pass" });
    expect(wordChain.outcome(passed)).toEqual({ winner: 1 });
  });

  it("uses server-added custom pairs and blocks repeats", () => {
    const state = {
      ...fromFront(),
      config: { turnSeconds: 0 as const, extraPairs: ["front porch"] },
    };
    expect(play(state, 0, { type: "word", word: "porch" }).pending).toBeNull();
    expect(
      wordChain.applyMove(state, { type: "word", word: "front" }, 0, rng).ok
    ).toBe(false);
  });
});
