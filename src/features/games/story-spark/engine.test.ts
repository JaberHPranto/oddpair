import { describe, expect, it } from "vitest";
import type { Seat } from "../engine";
import { createRng } from "../rng";
import type { StorySparkMove, StorySparkState } from "./engine";
import { storySpark } from "./engine";

const rng = createRng(1);

function play(state: StorySparkState, seat: Seat, move: StorySparkMove) {
  const result = storySpark.applyMove(state, move, seat, rng);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.state;
}

const scene = (text = "A scene long enough to count as one.") => ({
  type: "ai" as const,
  text,
  choices: ["a", "b", "c"],
});

describe("storySpark", () => {
  it("alternates picks and ends after the AI writes the finale", () => {
    let state = storySpark.init({ genre: "cozy", turns: 3 }, 0, rng);
    expect(state.phase).toBe("waiting-ai");
    state = play(state, 0, scene());
    state = play(state, 0, { type: "choose", index: 1 });
    expect(state).toMatchObject({ phase: "waiting-ai", turn: 1, picks: 1 });
    state = play(play(state, 0, scene()), 1, {
      type: "write",
      text: "They dance",
    });
    state = play(play(state, 0, scene()), 0, { type: "choose", index: 0 });
    expect(state.finale).toBe(true);
    state = play(state, 0, { type: "ai", text: "The end.", choices: [] });
    expect(storySpark.outcome(state)).toEqual({ winner: null });
  });

  it("blocks picks while the AI writes, out-of-turn picks and rude text", () => {
    const waiting = storySpark.init(storySpark.defaultConfig, 0, rng);
    expect(
      storySpark.applyMove(waiting, { type: "choose", index: 0 }, 0, rng).ok
    ).toBe(false);
    const choosing = play(waiting, 0, scene());
    expect(
      storySpark.applyMove(choosing, { type: "choose", index: 0 }, 1, rng).ok
    ).toBe(false);
    expect(
      storySpark.applyMove(
        choosing,
        { type: "write", text: "shit happens" },
        0,
        rng
      ).ok
    ).toBe(false);
  });

  it("can retry after an error and end politely when AI is unavailable", () => {
    let state = play(storySpark.init(storySpark.defaultConfig, 0, rng), 0, {
      type: "ai-error",
    });
    state = play(state, 1, { type: "retry" });
    expect(state.phase).toBe("waiting-ai");
    state = play(state, 0, { type: "ai-unavailable", note: "Out of credits" });
    expect(state).toMatchObject({ phase: "done", endNote: "Out of credits" });
  });
});
