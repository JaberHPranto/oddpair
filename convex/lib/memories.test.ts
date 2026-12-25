import { describe, expect, it } from "vitest";
import { onThisDayLabel } from "./memories";

describe("onThisDayLabel", () => {
  it("matches the same date in earlier years", () => {
    expect(onThisDayLabel("2025-12-25", "2026-12-25")).toBe("A year ago today");
    expect(onThisDayLabel("2023-12-25", "2026-12-25")).toBe(
      "3 years ago today"
    );
  });

  it("matches a month ago, across the new year", () => {
    expect(onThisDayLabel("2026-11-25", "2026-12-25")).toBe(
      "A month ago today"
    );
    expect(onThisDayLabel("2025-12-15", "2026-01-15")).toBe(
      "A month ago today"
    );
  });

  it("skips other days and today itself", () => {
    expect(onThisDayLabel("2026-12-24", "2026-12-25")).toBeNull();
    expect(onThisDayLabel("2026-12-25", "2026-12-25")).toBeNull();
    // 31 March has no 31 February a month earlier.
    expect(onThisDayLabel("2026-02-28", "2026-03-31")).toBeNull();
  });
});
