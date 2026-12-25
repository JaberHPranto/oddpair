import { describe, expect, it } from "vitest";
import {
  dhakaDay,
  dhakaMonth,
  dhakaMonthStart,
  nextDhakaMonthStart,
} from "./dhaka-time";

describe("dhaka time", () => {
  it("rolls the day over at midnight Dhaka, not UTC", () => {
    expect(dhakaDay(Date.UTC(2026, 11, 24, 17, 59))).toBe("2026-12-24");
    expect(dhakaDay(Date.UTC(2026, 11, 24, 18, 0))).toBe("2026-12-25");
  });

  it("finds month boundaries in Dhaka", () => {
    const now = Date.UTC(2026, 11, 31, 18, 30); // 1 Jan 00:30 in Dhaka
    expect(dhakaMonth(now)).toBe("2027-01");
    expect(dhakaMonthStart(now)).toBe(Date.UTC(2026, 11, 31, 18, 0));
    expect(nextDhakaMonthStart(Date.UTC(2026, 11, 15))).toBe(
      Date.UTC(2026, 11, 31, 18, 0)
    );
  });
});
