import { describe, expect, it } from "vitest";
import { flagOn } from "./flags";

const base = {
  key: "new-home",
  enabled: true,
  percentage: 0,
  roles: [],
  userIds: [],
};

describe("flagOn", () => {
  it("respects enabled, named players, roles and percentage", () => {
    expect(
      flagOn(
        { ...base, enabled: false, percentage: 100 },
        { id: "u1", role: "user" }
      )
    ).toBe(false);
    expect(
      flagOn({ ...base, userIds: ["u1"] }, { id: "u1", role: "user" })
    ).toBe(true);
    expect(
      flagOn(
        { ...base, percentage: 100, roles: ["superuser"] },
        { id: "u1", role: "user" }
      )
    ).toBe(false);
    expect(
      flagOn({ ...base, percentage: 100 }, { id: "u1", role: "user" })
    ).toBe(true);
    const share = Array.from({ length: 1000 }, (_, index) =>
      flagOn({ ...base, percentage: 30 }, { id: `user-${index}`, role: "user" })
    ).filter(Boolean).length;
    expect(share).toBeGreaterThan(220);
    expect(share).toBeLessThan(380);
  });
});
