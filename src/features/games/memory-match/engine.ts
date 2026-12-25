import type { GameEngine, MoveResult, Seat } from "../engine";
import { otherSeat } from "../engine";

/**
 * Memory Match: flip two cards; a pair stays yours and you go again, a miss
 * passes the turn. Most pairs wins. Card faces are only sent once flipped.
 */

const CARD_SETS = {
  duo: [
    "duo-hey",
    "duo-wave",
    "duo-cheer",
    "duo-thinking",
    "duo-cards",
    "duo-detective",
    "duo-laugh",
    "duo-faceoff",
    "duo-highfive",
    "duo-oops",
    "duo-celebrate",
    "duo-cozy",
  ],
  mood: [
    "mood-grumpy",
    "mood-kiss",
    "mood-cry",
    "mood-shocked",
    "mood-shades",
    "mood-confused",
    "mood-rage",
    "mood-blush",
    "mood-sleepy",
    "mood-meh",
    "mood-hype",
    "mood-hug",
  ],
  faces: [
    "face-fox-smug",
    "face-bun-happy",
    "face-fox-angry",
    "face-bun-shock",
    "face-fox-cool",
    "face-bun-stars",
    "face-fox-yell",
    "face-bun-wink",
    "char-fox",
    "char-bun",
    "duo-gaming",
    "duo-loading",
  ],
} as const;
type CardSet = keyof typeof CARD_SETS;

export interface MemoryConfig {
  pairs: 6 | 8 | 10 | 12;
  set: CardSet;
}

export interface MemoryState {
  config: MemoryConfig;
  done: boolean;
  faces: string[];
  first: number | null;
  lastMiss: [number, number] | null;
  owner: (Seat | null)[];
  turn: Seat;
}

export interface MemoryMove {
  index: number;
  type: "flip";
}

export interface MemoryView {
  cards: { face: string | null; owner: Seat | null }[];
  config: MemoryConfig;
  done: boolean;
  first: number | null;
  lastMiss: [number, number] | null;
  scores: [number, number];
  turn: Seat | null;
}

function scores(state: MemoryState): [number, number] {
  const result: [number, number] = [0, 0];
  for (const owner of state.owner) {
    if (owner !== null) {
      result[owner] += 0.5;
    }
  }
  return result;
}

export const memoryMatch: GameEngine<
  MemoryConfig,
  MemoryState,
  MemoryMove,
  MemoryView
> = {
  defaultConfig: { pairs: 8, set: "duo" },

  parseConfig(raw) {
    const { pairs = 8, set = "duo" } = (raw ?? {}) as Record<string, unknown>;
    if (
      !(
        [6, 8, 10, 12].includes(pairs as number) &&
        (set === "duo" || set === "mood" || set === "faces")
      )
    ) {
      return null;
    }
    return { pairs: pairs as MemoryConfig["pairs"], set };
  },

  init(config, round, rng) {
    const chosen = rng.shuffle(CARD_SETS[config.set]).slice(0, config.pairs);
    const faces = rng.shuffle([...chosen, ...chosen]);
    return {
      config,
      faces,
      owner: faces.map(() => null),
      turn: round % 2 === 0 ? 0 : 1,
      first: null,
      lastMiss: null,
      done: false,
    };
  },

  parseMove(raw) {
    const { type, index } = (raw ?? {}) as Record<string, unknown>;
    return type === "flip" && Number.isInteger(index)
      ? { type, index: index as number }
      : null;
  },

  applyMove(state, move, seat): MoveResult<MemoryState> {
    if (state.done) {
      return { ok: false, error: "The round is over" };
    }
    if (state.turn !== seat) {
      return { ok: false, error: "Not your turn" };
    }
    const { index } = move;
    if (
      index < 0 ||
      index >= state.faces.length ||
      state.owner[index] !== null ||
      index === state.first
    ) {
      return { ok: false, error: "Pick a face-down card" };
    }
    if (state.first === null) {
      return { ok: true, state: { ...state, first: index, lastMiss: null } };
    }
    const { first } = state;
    if (state.faces[first] === state.faces[index]) {
      const owner = [...state.owner];
      owner[first] = seat;
      owner[index] = seat;
      const done = owner.every((entry) => entry !== null);
      return {
        ok: true,
        state: { ...state, owner, first: null, lastMiss: null, done },
      };
    }
    return {
      ok: true,
      state: {
        ...state,
        first: null,
        lastMiss: [first, index],
        turn: otherSeat(seat),
      },
    };
  },

  turn(state) {
    return state.done ? null : state.turn;
  },
  waitingOn: () => [],
  outcome(state) {
    if (!state.done) {
      return null;
    }
    const [a, b] = scores(state);
    let winner: Seat | null = null;
    if (a !== b) {
      winner = a > b ? 0 : 1;
    }
    return { winner };
  },

  view(state, _seat, reveal) {
    const visible = new Set([state.first, ...(state.lastMiss ?? [])]);
    return {
      config: state.config,
      cards: state.faces.map((face, index) => ({
        face:
          reveal ||
          state.done ||
          state.owner[index] !== null ||
          visible.has(index)
            ? face
            : null,
        owner: state.owner[index] ?? null,
      })),
      turn: state.done ? null : state.turn,
      first: state.first,
      lastMiss: state.lastMiss,
      scores: scores(state),
      done: state.done,
    };
  },
};
