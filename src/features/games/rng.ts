// biome-ignore-all lint/suspicious/noBitwiseOperators: 32-bit hashing and PRNG maths need bit operations
/**
 * Seeded randomness so a session can be replayed from its seed and moves.
 * mulberry32: tiny, fast, good enough for shuffles and dealing.
 */
export interface Rng {
  /** Integer in [min, max] inclusive. */
  int: (min: number, max: number) => number;
  /** Float in [0, 1). */
  next: () => number;
  shuffle: <T>(items: readonly T[]) => T[];
}

/** Hashes any string (session id, seed + move number) to a 32-bit seed. */
export function hashSeed(input: string): number {
  let hash = 2_166_136_261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return hash >>> 0;
}

export function createRng(seed: number | string): Rng {
  let state = typeof seed === "string" ? hashSeed(seed) : seed >>> 0;
  const next = () => {
    state = (state + 0x6d_2b_79_f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  const int = (min: number, max: number) =>
    min + Math.floor(next() * (max - min + 1));
  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swap = int(0, index);
      [copy[index], copy[swap]] = [copy[swap] as T, copy[index] as T];
    }
    return copy;
  };
  return { next, int, shuffle };
}

/** The RNG for one step of a session, so every step is reproducible. */
export function stepRng(seed: string, round: number, step: number): Rng {
  return createRng(`${seed}:${round}:${step}`);
}
