import { describe, expect, it } from "vitest";
import {
  ACCESSORIES,
  EMPTY_PROGRESS,
  isUnlocked,
  lookProblem,
  PATTERNS,
  unlockProgress,
} from "./looks";

describe("avatar looks", () => {
  it("starts with only the plain pattern and no accessory", () => {
    const open = [...PATTERNS, ...ACCESSORIES].filter((item) =>
      isUnlocked(item, EMPTY_PROGRESS)
    );
    expect(open.map((item) => item.id)).toEqual(["plain", "none"]);
  });

  it("unlocks by stat thresholds", () => {
    const progress = { ...EMPTY_PROGRESS, games: 10, wins: 5 };
    expect(
      lookProblem({ pattern: "stripes", accessory: "bow" }, progress)
    ).toBeNull();
    expect(
      lookProblem({ pattern: "sunburst", accessory: "none" }, progress)
    ).toBeNull();
    expect(
      lookProblem({ pattern: "plain", accessory: "crown" }, progress)
    ).toBe("Crown unlocks when you win 5 ranked games in a row");
  });

  it("reports progress towards an unlock", () => {
    const stripes = PATTERNS.find((item) => item.id === "stripes");
    expect(
      stripes && unlockProgress(stripes, { ...EMPTY_PROGRESS, games: 4 })
    ).toBe(0.4);
  });

  it("has unique ids", () => {
    expect(new Set(PATTERNS.map((item) => item.id)).size).toBe(PATTERNS.length);
    expect(new Set(ACCESSORIES.map((item) => item.id)).size).toBe(
      ACCESSORIES.length
    );
  });
});
