import { describe, expect, it } from "vitest";
import { replayState } from "./replay";

describe("replayState", () => {
  it("rebuilds a Code Breaker round from its moves", () => {
    const moves = [
      {
        round: 0,
        step: 1,
        seat: 0 as const,
        payload: { type: "secret", code: "1234" },
      },
      {
        round: 0,
        step: 2,
        seat: 1 as const,
        payload: { type: "secret", code: "5678" },
      },
      {
        round: 0,
        step: 3,
        seat: 0 as const,
        payload: { type: "guess", code: "5679" },
      },
    ];
    const config = { digits: 4, allowRepeats: false, maxGuesses: 10 };
    const partial = replayState("code-breaker", config, "seed", moves, 2);
    expect(partial?.state.phase).toBe("guessing");
    const full = replayState("code-breaker", config, "seed", moves, 3);
    expect(full?.state.guesses[0]).toHaveLength(1);
  });
});
