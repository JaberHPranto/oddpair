/**
 * Shared stroke format for the drawing games. Points are flattened
 * [x0, y0, x1, y1, …] on a 0–1000 square so every screen agrees.
 */

export const CANVAS_SIZE = 1000;
export const PALETTE = [
  "#1d1b2e",
  "#ff5a5f",
  "#ffcf3f",
  "#2ec4a6",
  "#5b8def",
  "#a175e8",
] as const;
export const WIDTHS = [6, 14, 28] as const;

const MAX_POINTS = 120;
export const MAX_STROKES = 150;

export interface Stroke {
  color: number;
  points: number[];
  width: number;
}

/** Validates an untrusted stroke; returns null when it's not usable. */
export function parseStroke(raw: unknown): Stroke | null {
  const { points, color, width } = (raw ?? {}) as Record<string, unknown>;
  if (
    !Array.isArray(points) ||
    points.length < 2 ||
    points.length % 2 !== 0 ||
    points.length > MAX_POINTS * 2
  ) {
    return null;
  }
  if (
    !points.every(
      (value) =>
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 0 &&
        value <= CANVAS_SIZE
    )
  ) {
    return null;
  }
  if (
    typeof color !== "number" ||
    !Number.isInteger(color) ||
    color < 0 ||
    color >= PALETTE.length
  ) {
    return null;
  }
  if (
    typeof width !== "number" ||
    !Number.isInteger(width) ||
    width < 0 ||
    width >= WIDTHS.length
  ) {
    return null;
  }
  return { points: points as number[], color, width };
}

/**
 * Thins a freehand line to at most MAX_POINTS points by dropping points
 * closer than `minGap` to the last kept one, then sampling evenly.
 */
export function simplifyPoints(points: number[], minGap = 6): number[] {
  const kept: number[] = [];
  for (let index = 0; index < points.length; index += 2) {
    const x = Math.round(points[index] as number);
    const y = Math.round(points[index + 1] as number);
    const lastX = kept.at(-2);
    const lastY = kept.at(-1);
    if (
      lastX === undefined ||
      lastY === undefined ||
      Math.hypot(x - lastX, y - lastY) >= minGap ||
      index >= points.length - 2
    ) {
      kept.push(
        Math.min(CANVAS_SIZE, Math.max(0, x)),
        Math.min(CANVAS_SIZE, Math.max(0, y))
      );
    }
  }
  const pairs = kept.length / 2;
  if (pairs <= MAX_POINTS) {
    return kept;
  }
  const sampled: number[] = [];
  for (let step = 0; step < MAX_POINTS; step += 1) {
    const pair = Math.round((step * (pairs - 1)) / (MAX_POINTS - 1));
    sampled.push(kept[pair * 2] as number, kept[pair * 2 + 1] as number);
  }
  return sampled;
}
