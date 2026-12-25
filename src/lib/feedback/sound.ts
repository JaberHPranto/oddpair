/**
 * Sound effects and background music. All audio in `public/sounds` is
 * original, synthesized by `scripts/audio/synth.py`, so it is free to use.
 *
 * Effects use the Web Audio API (low latency, overlapping plays). Browsers
 * only allow audio after a user gesture, so the context is created lazily on
 * the first play. Every call is a no-op when disabled or unsupported.
 */

import { feedbackPrefs } from "./prefs";

export const SOUND_FILES = {
  tap: "/sounds/tap.mp3",
  flip: "/sounds/flip.mp3",
  correct: "/sounds/correct.mp3",
  wrong: "/sounds/wrong.mp3",
  win: "/sounds/win.mp3",
  lose: "/sounds/lose.mp3",
  reaction: "/sounds/reaction.mp3",
  yourTurn: "/sounds/your-turn.mp3",
} as const;

export const MUSIC_FILE = "/sounds/music-loop.mp3";

export type SoundKind = keyof typeof SOUND_FILES;

let context: AudioContext | null = null;
const buffers = new Map<SoundKind, Promise<AudioBuffer | null>>();

function getContext(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) {
    return null;
  }
  context ??= new AudioContext();
  return context;
}

function load(ctx: AudioContext, kind: SoundKind): Promise<AudioBuffer | null> {
  let pending = buffers.get(kind);
  if (!pending) {
    pending = fetch(SOUND_FILES[kind])
      .then((response) => response.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .catch(() => null);
    buffers.set(kind, pending);
  }
  return pending;
}

export async function playSound(
  kind: SoundKind,
  options: { enabled?: boolean; volume?: number } = {}
): Promise<void> {
  const { enabled = feedbackPrefs().sounds, volume = 0.8 } = options;
  if (!enabled) {
    return;
  }
  const ctx = getContext();
  if (!ctx) {
    return;
  }
  if (ctx.state === "suspended") {
    await ctx.resume().catch(() => undefined);
  }
  const buffer = await load(ctx, kind);
  if (!buffer) {
    return;
  }
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.buffer = buffer;
  source.connect(gain).connect(ctx.destination);
  source.start();
}

let music: HTMLAudioElement | null = null;

/** Starts the looping background track. Call from a user gesture. */
export function startMusic(
  options: { enabled?: boolean; volume?: number } = {}
) {
  const { enabled = true, volume = 0.35 } = options;
  if (!enabled || typeof Audio === "undefined") {
    return;
  }
  music ??= Object.assign(new Audio(MUSIC_FILE), {
    loop: true,
    preload: "auto",
  });
  music.volume = volume;
  music.play().catch(() => undefined);
}

export function stopMusic() {
  music?.pause();
}
