import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MUSIC_FILE,
  playSound,
  SOUND_FILES,
  startMusic,
  stopMusic,
} from "./sound";

describe("sound kit", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("points every sound at a file in public/", () => {
    for (const file of [...Object.values(SOUND_FILES), MUSIC_FILE]) {
      expect(existsSync(join(process.cwd(), "public", file))).toBe(true);
    }
  });

  it("does nothing when disabled", async () => {
    const AudioContext = vi.fn();
    vi.stubGlobal("AudioContext", AudioContext);
    await playSound("tap", { enabled: false });
    expect(AudioContext).not.toHaveBeenCalled();
  });

  it("does not create music when disabled", () => {
    const Audio = vi.fn();
    vi.stubGlobal("Audio", Audio);
    startMusic({ enabled: false });
    stopMusic();
    expect(Audio).not.toHaveBeenCalled();
  });
});
