import { describe, expect, it } from "vitest";
import { LOVE_LANGUAGE_QUESTIONS } from "../content/love-languages";
import { createRng } from "../rng";
import { playMoves, refusal } from "../test-helpers";
import { loveLanguage, profileOf, topOf } from "./engine";

const allFirst = LOVE_LANGUAGE_QUESTIONS.map(() => 0);
const allSecond = LOVE_LANGUAGE_QUESTIONS.map(() => 1);
const fresh = () => loveLanguage.init({}, 0, createRng(1));

describe("love language content", () => {
  it("pairs every two languages exactly once", () => {
    const pairs = LOVE_LANGUAGE_QUESTIONS.map((q) =>
      q.options
        .map((option) => option.language)
        .sort()
        .join("+")
    );
    expect(new Set(pairs).size).toBe(10);
  });
});

describe("loveLanguage", () => {
  it("scores each language from the picks", () => {
    const profile = profileOf(allFirst);
    expect(Object.values(profile).reduce((a, b) => a + b, 0)).toBe(10);
    expect(topOf(profile).length).toBeGreaterThan(0);
  });

  it("keeps answers private until both guesses are in", () => {
    let state = playMoves(loveLanguage, fresh(), [
      [0, { type: "answers", picks: allFirst }],
      [1, { type: "answers", picks: allSecond }],
    ]);
    expect(state.phase).toBe("guess");
    expect(loveLanguage.view(state, 0, false).profiles).toBeNull();
    const [theirTop] = topOf(profileOf(allSecond));
    state = playMoves(loveLanguage, state, [
      [0, { type: "guess", language: theirTop }],
      [1, { type: "guess", language: "gifts" }],
    ]);
    const view = loveLanguage.view(state, 0, false);
    expect(view.profiles).not.toBeNull();
    expect(view.correct?.[0]).toBe(true);
    expect(loveLanguage.outcome(state)).toEqual({ winner: null });
  });

  it("checks answer length and order of phases", () => {
    expect(
      refusal(loveLanguage, fresh(), 0, { type: "answers", picks: [0, 1] })
    ).toBe("unparseable");
    expect(
      refusal(loveLanguage, fresh(), 0, { type: "guess", language: "time" })
    ).toBe("Answer first");
  });
});
