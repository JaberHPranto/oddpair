import { afterEach, describe, expect, it, vi } from "vitest";
import { HAPTIC_PATTERNS, vibrate } from "./haptics";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("vibrate", () => {
  it("plays the pattern for the given kind", () => {
    const spy = vi.fn(() => true);
    vi.stubGlobal("navigator", { vibrate: spy });

    expect(vibrate("success")).toBe(true);
    expect(spy).toHaveBeenCalledWith([...HAPTIC_PATTERNS.success]);
  });

  it("does nothing when haptics are turned off", () => {
    const spy = vi.fn(() => true);
    vi.stubGlobal("navigator", { vibrate: spy });

    expect(vibrate("tap", { enabled: false })).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });

  it("does nothing when the browser has no Vibration API (iOS)", () => {
    vi.stubGlobal("navigator", {});
    expect(vibrate("tap")).toBe(false);
  });
});
