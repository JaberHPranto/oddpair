import { describe, expect, it } from "vitest";
import {
  filterInviteInput,
  formatInviteCode,
  generateInviteCode,
  normaliseInviteCode,
} from "./code";

const AMBIGUOUS = /[O0I1]/u;
const CODE = /^[A-HJ-NP-Z2-9]{6}$/u;

describe("invite codes", () => {
  it("generates readable 6-character codes", () => {
    for (let index = 0; index < 500; index += 1) {
      const code = generateInviteCode();
      expect(code).toMatch(CODE);
      expect(code).not.toMatch(AMBIGUOUS);
    }
  });

  it("maps each random byte to one alphabet letter", () => {
    expect(generateInviteCode(new Uint8Array([0, 1, 31, 32, 255, 24]))).toBe(
      "AB9A92"
    );
  });

  it("normalises what people type", () => {
    expect(normaliseInviteCode(" k7q·2xm ")).toBe("K7Q2XM");
    expect(normaliseInviteCode("k7q-2xm")).toBe("K7Q2XM");
    expect(normaliseInviteCode("K7Q2X")).toBeNull();
    expect(normaliseInviteCode("K7Q2X0")).toBeNull();
  });

  it("filters the box input to allowed characters", () => {
    expect(filterInviteInput("k7o q2i1xm9")).toBe("K7Q2XM");
  });

  it("formats with a middle dot", () => {
    expect(formatInviteCode("K7Q2XM")).toBe("K7Q·2XM");
  });
});
