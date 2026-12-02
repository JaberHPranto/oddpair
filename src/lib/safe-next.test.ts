import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/j/K7Q2XM")).toBe("/j/K7Q2XM");
  });

  it("rejects other sites and junk", () => {
    expect(safeNext("https://evil.example")).toBe("/play");
    expect(safeNext("//evil.example")).toBe("/play");
    expect(safeNext("/\\evil.example")).toBe("/play");
    expect(safeNext(null)).toBe("/play");
  });
});
