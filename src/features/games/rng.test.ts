import { describe, expect, it } from "vitest";
import { createRng, stepRng } from "./rng";

describe("rng", () => {
  it("is deterministic for the same seed", () => {
    const a = createRng("session-1");
    const b = createRng("session-1");
    expect([a.next(), a.next(), a.int(1, 6)]).toEqual([
      b.next(),
      b.next(),
      b.int(1, 6),
    ]);
  });

  it("differs between seeds and steps", () => {
    expect(createRng("a").next()).not.toBe(createRng("b").next());
    expect(stepRng("s", 0, 1).next()).not.toBe(stepRng("s", 0, 2).next());
  });

  it("keeps ints in range and shuffles without losing items", () => {
    const rng = createRng(42);
    for (let index = 0; index < 200; index += 1) {
      const value = rng.int(3, 5);
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThanOrEqual(5);
    }
    const deck = Array.from({ length: 20 }, (_, index) => index);
    expect(rng.shuffle(deck).toSorted((x, y) => x - y)).toEqual(deck);
  });
});
