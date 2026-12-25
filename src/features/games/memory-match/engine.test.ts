import { describe, expect, it } from "vitest";
import type { Seat } from "../engine";
import { createRng } from "../rng";
import type { MemoryState } from "./engine";
import { memoryMatch } from "./engine";

const rng = createRng(2);

function flip(state: MemoryState, seat: Seat, index: number) {
  const result = memoryMatch.applyMove(
    state,
    { type: "flip", index },
    seat,
    rng
  );
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.state;
}

describe("memoryMatch", () => {
  it("lays out pairs and hides faces", () => {
    const state = memoryMatch.init({ pairs: 6, set: "mood" }, 0, rng);
    expect(state.faces).toHaveLength(12);
    expect(
      memoryMatch
        .view(state, 0, false)
        .cards.every((card) => card.face === null)
    ).toBe(true);
  });

  it("keeps the turn on a pair and passes it on a miss", () => {
    let state = memoryMatch.init({ pairs: 6, set: "duo" }, 0, rng);
    const a = 0;
    const pair = state.faces.findIndex(
      (face, index) => index !== a && face === state.faces[a]
    );
    state = flip(flip(state, 0, a), 0, pair);
    expect(state.turn).toBe(0);
    expect(memoryMatch.view(state, 1, false).scores).toEqual([1, 0]);
    // Flip two different faces that aren't matched yet: a guaranteed miss.
    const left = state.faces.findIndex(
      (_, index) => state.owner[index] === null
    );
    const right = state.faces.findIndex(
      (face, index) => state.owner[index] === null && face !== state.faces[left]
    );
    state = flip(flip(state, 0, left), 0, right);
    expect(state.turn).toBe(1);
    expect(memoryMatch.view(state, 1, false).cards[right]?.face).not.toBeNull();
  });

  it("refuses matched or doubled cards", () => {
    const state = flip(
      memoryMatch.init({ pairs: 6, set: "faces" }, 0, rng),
      0,
      3
    );
    expect(
      memoryMatch.applyMove(state, { type: "flip", index: 3 }, 0, rng).ok
    ).toBe(false);
  });
});
