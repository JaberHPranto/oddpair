import { describe, expect, it } from "vitest";
import { coupleTrivia } from "./couple-trivia/engine";
import type { Seat } from "./engine";
import type { PickDeckState } from "./pick-deck";
import { createRng } from "./rng";
import { thisOrThat } from "./this-or-that/engine";

const rng = createRng(9);

function pick<C>(
  engine: typeof coupleTrivia | typeof thisOrThat,
  state: PickDeckState<C>,
  seat: Seat,
  option: number
) {
  // biome-ignore lint/suspicious/noExplicitAny: test helper over two engine configs
  const result = (engine as any).applyMove(
    state,
    { type: "pick", option },
    seat,
    rng
  );
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.state as PickDeckState<C>;
}

describe("pick deck games", () => {
  it("hides the other pick and the right answer until both picked", () => {
    let state = coupleTrivia.init({ pack: "general", count: 5 }, 0, rng);
    state = pick(coupleTrivia, state, 0, 0);
    const view = coupleTrivia.view(state, 1, false);
    expect(view.history).toHaveLength(0);
    expect(view.card).not.toHaveProperty("answer");
    expect(
      JSON.stringify(coupleTrivia.view(state, 0, false).card)
    ).not.toContain('"answer"');
    state = pick(coupleTrivia, state, 1, 2);
    expect(coupleTrivia.view(state, 1, false).history[0]?.picks).toEqual([
      0, 2,
    ]);
  });

  it("scores trivia by right answers", () => {
    let state = coupleTrivia.init({ pack: "food", count: 5 }, 0, rng);
    const deck = state.cards;
    for (let index = 0; index < deck.length; index += 1) {
      const view = coupleTrivia.view(state, 0, true);
      expect(view.index).toBe(index);
      // Seat 0 always picks 0, seat 1 always picks 1.
      state = pick(coupleTrivia, pick(coupleTrivia, state, 0, 0), 1, 1);
    }
    const [a, b] = coupleTrivia.view(state, 0, true).scores;
    const outcome = coupleTrivia.outcome(state);
    const expected = a === b ? null : Number(b > a);
    expect(outcome).toEqual({ winner: expected });
  });

  it("This or That counts agreement and has no winner", () => {
    let state = thisOrThat.init({ count: 5 }, 0, rng);
    for (let index = 0; index < 5; index += 1) {
      state = pick(
        thisOrThat,
        pick(thisOrThat, state, 0, 0),
        1,
        index < 3 ? 0 : 1
      );
    }
    expect(thisOrThat.view(state, 0, true).agreed).toBe(3);
    expect(thisOrThat.outcome(state)).toEqual({ winner: null });
  });

  it("rejects double picks and bad options", () => {
    const state = pick(thisOrThat, thisOrThat.init({ count: 5 }, 0, rng), 0, 1);
    expect(
      thisOrThat.applyMove(state, { type: "pick", option: 0 }, 0, rng).ok
    ).toBe(false);
    expect(
      thisOrThat.applyMove(state, { type: "pick", option: 5 }, 1, rng).ok
    ).toBe(false);
  });
});
