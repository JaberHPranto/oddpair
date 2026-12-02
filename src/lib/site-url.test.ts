import { describe, expect, it } from "vitest";
import { absoluteUrl, getSiteUrl, inviteUrl } from "./site-url";

const VERCEL = "https://oddpair.vercel.app";
const WITHOUT_PATH = /without a path/u;
const HTTP_ONLY = /http or https/u;
const NOT_A_URL = /not a valid URL/u;
const INVALID_CODE = /Invalid invite code/u;

describe("getSiteUrl", () => {
  it("parses the configured origin", () => {
    expect(getSiteUrl(VERCEL).origin).toBe(VERCEL);
  });

  it("accepts a trailing slash", () => {
    expect(getSiteUrl(`${VERCEL}/`).origin).toBe(VERCEL);
  });

  it("falls back to localhost when unset", () => {
    expect(getSiteUrl("").origin).toBe("http://localhost:3000");
  });

  it("rejects values with a path", () => {
    expect(() => getSiteUrl(`${VERCEL}/app`)).toThrow(WITHOUT_PATH);
  });

  it("rejects non-http protocols", () => {
    expect(() => getSiteUrl("ftp://oddpair.app")).toThrow(HTTP_ONLY);
  });

  it("rejects garbage", () => {
    expect(() => getSiteUrl("not a url")).toThrow(NOT_A_URL);
  });
});

describe("absoluteUrl", () => {
  it("joins paths onto the origin", () => {
    expect(absoluteUrl("/play", VERCEL)).toBe(`${VERCEL}/play`);
    expect(absoluteUrl("ranks", VERCEL)).toBe(`${VERCEL}/ranks`);
  });

  it("keeps authority-relative paths on this site", () => {
    expect(absoluteUrl("//example.org/play", VERCEL)).toBe(
      `${VERCEL}/example.org/play`
    );
    expect(absoluteUrl("/\\example.org/play", VERCEL)).toBe(
      `${VERCEL}/example.org/play`
    );
  });

  it("follows a domain change without code changes", () => {
    expect(absoluteUrl("/play", "https://oddpair.app")).toBe(
      "https://oddpair.app/play"
    );
  });
});

describe("inviteUrl", () => {
  it("builds a join link from a code", () => {
    expect(inviteUrl("K7Q2XM", VERCEL)).toBe(`${VERCEL}/j/K7Q2XM`);
  });

  it("normalises spacing, separators and case", () => {
    expect(inviteUrl("k7q·2xm", VERCEL)).toBe(`${VERCEL}/j/K7Q2XM`);
    expect(inviteUrl("K7Q 2XM", VERCEL)).toBe(`${VERCEL}/j/K7Q2XM`);
  });

  it("rejects confusable characters and wrong lengths", () => {
    expect(() => inviteUrl("K7O2XM", VERCEL)).toThrow(INVALID_CODE);
    expect(() => inviteUrl("K7Q21M", VERCEL)).toThrow(INVALID_CODE);
    expect(() => inviteUrl("K7Q2X", VERCEL)).toThrow(INVALID_CODE);
  });
});
