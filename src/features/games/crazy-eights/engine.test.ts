import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import type { CrazyEightsState } from "./engine";
import { crazyEights, rankOf } from "./engine";

const rng = createRng(11);

function base(): CrazyEightsState {
  return {
    config: { handSize: 7 },
    stock: ["2C", "3C"],
    discard: ["5H"],
    hands: [
      ["9H", "8S", "KD"],
      ["5S", "QC"],
    ],
    suit: "H",
    turn: 0,
    drew: false,
    stuckPasses: 0,
    winner: null,
    done: false,
  };
}

describe("crazyEights", () => {
  it("deals hands, never starts on an eight, and hides the other hand", () => {
    const state = crazyEights.init({ handSize: 7 }, 0, rng);
    expect(state.hands[0]).toHaveLength(7);
    expect(
      state.stock.length + state.hands[0].length + state.hands[1].length + 1
    ).toBe(52);
    expect(rankOf(state.discard[0] as string)).not.toBe("8");
    const view = crazyEights.view(state, 1, false);
    expect(view.opponentHand).toBeNull();
    expect(JSON.stringify(view)).not.toContain(state.stock[0] as string);
  });

  it("allows matching suit or rank, and eights pick the suit", () => {
    expect(
      crazyEights.applyMove(base(), { type: "play", card: "KD" }, 0, rng).ok
    ).toBe(false);
    expect(
      crazyEights.applyMove(base(), { type: "play", card: "8S" }, 0, rng).ok
    ).toBe(false);
    const result = crazyEights.applyMove(
      base(),
      { type: "play", card: "8S", suit: "C" },
      0,
      rng
    );
    expect(result.ok && result.state.suit).toBe("C");
  });

  it("must draw before passing, then may pass", () => {
    expect(crazyEights.applyMove(base(), { type: "pass" }, 0, rng).ok).toBe(
      false
    );
    const drew = crazyEights.applyMove(base(), { type: "draw" }, 0, rng);
    if (!drew.ok) {
      throw new Error(drew.error);
    }
    expect(drew.state.hands[0]).toContain("2C");
    const passed = crazyEights.applyMove(drew.state, { type: "pass" }, 0, rng);
    expect(passed.ok && passed.state.turn).toBe(1);
  });

  it("wins by emptying the hand", () => {
    const state = {
      ...base(),
      hands: [["9H"], ["QC"]] as [string[], string[]],
    };
    const result = crazyEights.applyMove(
      state,
      { type: "play", card: "9H" },
      0,
      rng
    );
    expect(result.ok && crazyEights.outcome(result.state)).toEqual({
      winner: 0,
    });
  });
});
