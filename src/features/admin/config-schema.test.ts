import { describe, expect, it } from "vitest";
import { validateConfig } from "./config-schema";

describe("validateConfig", () => {
  it("accepts good values and rejects bad ones", () => {
    expect(validateConfig("monthlyAllowance", 30)).toBe(30);
    expect(validateConfig("monthlyAllowance", -1)).toBeNull();
    expect(validateConfig("killSwitch", "yes")).toBeNull();
    expect(validateConfig("models", ["deepseek/deepseek-v4-flash"])).toEqual([
      "deepseek/deepseek-v4-flash",
    ]);
    expect(validateConfig("models", ["not a slug"])).toBeNull();
    expect(
      validateConfig("creditCosts", { "story-spark": { start: 3, turn: 1 } })
    ).toBeTruthy();
    expect(
      validateConfig("creditCosts", { "story-spark": { start: 1.5, turn: 1 } })
    ).toBeNull();
    expect(validateConfig("unknownKey", 1)).toBeNull();
  });
});
