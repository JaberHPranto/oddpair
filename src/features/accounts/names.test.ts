import { describe, expect, it } from "vitest";
import { checkNickname, checkUsername, normaliseUsername } from "./names";

describe("checkUsername", () => {
  it("accepts and lowercases valid names", () => {
    expect(checkUsername("Pranto_Fox")).toEqual({
      ok: true,
      value: "pranto_fox",
    });
    expect(checkUsername("@rizu")).toEqual({ ok: true, value: "rizu" });
  });

  it("enforces length", () => {
    expect(checkUsername("ab")).toEqual({ ok: false, problem: "too-short" });
    expect(checkUsername("a".repeat(16))).toEqual({
      ok: false,
      problem: "too-long",
    });
  });

  it("allows only letters, numbers and underscores", () => {
    expect(checkUsername("odd pair")).toEqual({
      ok: false,
      problem: "bad-characters",
    });
    expect(checkUsername("odd-pair")).toEqual({
      ok: false,
      problem: "bad-characters",
    });
  });

  it("blocks reserved and rude names", () => {
    expect(checkUsername("Admin")).toEqual({ ok: false, problem: "reserved" });
    expect(checkUsername("sh1tlord")).toEqual({
      ok: false,
      problem: "not-allowed",
    });
  });
});

describe("normaliseUsername", () => {
  it("strips the @ and whitespace", () => {
    expect(normaliseUsername("  @Rizu ")).toBe("rizu");
  });
});

describe("checkNickname", () => {
  it("allows spaces and non-English letters for guests", () => {
    expect(checkNickname("  Rizu   B ")).toEqual({ ok: true, value: "Rizu B" });
    expect(checkNickname("রিজু")).toEqual({ ok: true, value: "রিজু" });
  });

  it("rejects symbols and rude names", () => {
    expect(checkNickname("<script>")).toEqual({
      ok: false,
      problem: "bad-characters",
    });
    expect(checkNickname("fuck off")).toEqual({
      ok: false,
      problem: "not-allowed",
    });
  });
});
