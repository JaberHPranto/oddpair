import type { Stroke } from "../draw-kit";
import { MAX_STROKES, parseStroke } from "../draw-kit";
import type { GameEngine, MoveResult, Seat } from "../engine";

/**
 * Draw Together: cooperative. A prompt, one shared canvas, both draw at the
 * same time. Each taps "finished" when happy; the round ends when both have.
 * Drawing again un-finishes you.
 */

const DRAW_PROMPTS = [
  "Our dream house",
  "A monster that lives under the bed",
  "The perfect pizza",
  "Our next holiday",
  "A brand-new animal",
  "A robot chef",
  "Breakfast on the moon",
  "A treehouse",
  "Our band's album cover",
  "A very fancy cake",
  "The fox and the rabbit on a road trip",
  "A garden from another planet",
  "Our superhero logos",
  "A cosy rainy day",
  "A boat made of snacks",
] as const;

export interface DrawTogetherState {
  finished: [boolean, boolean];
  prompt: string;
  strokes: (Stroke & { by: Seat })[];
}

export type DrawTogetherMove =
  | { type: "stroke"; stroke: Stroke }
  | { type: "undo" }
  | { type: "finish" };

export type DrawTogetherView = DrawTogetherState & { done: boolean };

function fail(error: string): MoveResult<DrawTogetherState> {
  return { ok: false, error };
}

const isDone = (state: DrawTogetherState) =>
  state.finished[0] && state.finished[1];

export const drawTogether: GameEngine<
  Record<string, never>,
  DrawTogetherState,
  DrawTogetherMove,
  DrawTogetherView
> = {
  defaultConfig: {},
  parseConfig: (raw) => (typeof raw === "object" && raw !== null ? {} : null),

  init(_config, _round, rng) {
    return {
      prompt:
        DRAW_PROMPTS[rng.int(0, DRAW_PROMPTS.length - 1)] ?? "A treehouse",
      strokes: [],
      finished: [false, false],
    };
  },

  parseMove(raw) {
    const { type, stroke } = (raw ?? {}) as Record<string, unknown>;
    if (type === "stroke") {
      const parsed = parseStroke(stroke);
      return parsed ? { type, stroke: parsed } : null;
    }
    return type === "undo" || type === "finish" ? { type } : null;
  },

  applyMove(state, move, seat) {
    if (isDone(state)) {
      return fail("The drawing is finished");
    }
    const finished: [boolean, boolean] = [...state.finished];
    if (move.type === "finish") {
      finished[seat] = true;
      return { ok: true, state: { ...state, finished } };
    }
    finished[seat] = false;
    if (move.type === "stroke") {
      if (state.strokes.length >= MAX_STROKES) {
        return fail("The canvas is full");
      }
      return {
        ok: true,
        state: {
          ...state,
          finished,
          strokes: [...state.strokes, { ...move.stroke, by: seat }],
        },
      };
    }
    // Undo removes this player's own latest stroke.
    const index = state.strokes.findLastIndex((stroke) => stroke.by === seat);
    if (index === -1) {
      return fail("Nothing of yours to undo");
    }
    return {
      ok: true,
      state: {
        ...state,
        finished,
        strokes: state.strokes.filter((_, position) => position !== index),
      },
    };
  },

  turn: (state) => (isDone(state) ? null : "both"),
  waitingOn: (state) =>
    isDone(state)
      ? []
      : ([0, 1] as const).filter((seat) => !state.finished[seat]),
  outcome: (state) => (isDone(state) ? { winner: null } : null),
  view: (state) => ({ ...state, done: isDone(state) }),
};
