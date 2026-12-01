import { describe, expect, it } from "vitest";
import { containsProfanity } from "./profanity";

describe("containsProfanity", () => {
  it("allows normal names", () => {
    for (const name of ["pranto_fox", "Rizu", "codecracker", "oddfox99"]) {
      expect(containsProfanity(name)).toBe(false);
    }
  });

  it("blocks obvious words, including inside usernames", () => {
    expect(containsProfanity("shit_happens")).toBe(true);
    expect(containsProfanity("bigfuckboy")).toBe(true);
  });

  it("sees through common letter swaps", () => {
    expect(containsProfanity("sh1t")).toBe(true);
    expect(containsProfanity("b!tch")).toBe(true);
    expect(containsProfanity("@sshole")).toBe(true);
  });

  it("only blocks short words when they stand alone", () => {
    expect(containsProfanity("sussex_fan")).toBe(false);
    expect(containsProfanity("dickens")).toBe(false);
    expect(containsProfanity("sex")).toBe(true);
  });
});
