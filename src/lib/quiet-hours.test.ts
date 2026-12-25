import { describe, expect, it } from "vitest";
import { hourIn, isQuiet } from "./quiet-hours";

const NOON_UTC = Date.UTC(2026, 11, 25, 12, 0);

describe("quiet hours", () => {
  it("reads the hour in the player's time zone", () => {
    expect(hourIn("Asia/Dhaka", NOON_UTC)).toBe(18);
    expect(hourIn("Not/AZone", NOON_UTC)).toBe(12);
  });

  it("handles windows that wrap past midnight", () => {
    const at = (hour: number) => Date.UTC(2026, 11, 25, hour - 6, 0); // Dhaka hour
    expect(isQuiet(22, 7, "Asia/Dhaka", at(23))).toBe(true);
    expect(isQuiet(22, 7, "Asia/Dhaka", at(6))).toBe(true);
    expect(isQuiet(22, 7, "Asia/Dhaka", at(12))).toBe(false);
    expect(isQuiet(13, 15, "Asia/Dhaka", at(14))).toBe(true);
    expect(isQuiet(undefined, 7, "Asia/Dhaka", at(3))).toBe(false);
  });
});
