import type { TruthOrDareDeck } from "../content/truth-or-dare";
import { TRUTH_OR_DARE } from "../content/truth-or-dare";
import type { GameEngine, MoveResult, Seat } from "../engine";
import { otherSeat } from "../engine";

/**
 * Truth or Dare: Couples. Cooperative, nobody wins. On your turn, pick truth
 * or dare, answer or do it, then tap done (or skip). Cards come from a
 * seeded shuffle of the chosen deck, so both phones show the same card.
 */

export interface TruthDareConfig {
  cards: 6 | 10 | 14;
  deck: TruthOrDareDeck | "mix";
}

type Kind = "truth" | "dare";

interface TruthDareCard {
  kind: Kind;
  text: string;
}

export interface TruthDareState {
  config: TruthDareConfig;
  /** The card waiting to be answered. */
  current: (TruthDareCard & { by: Seat }) | null;
  dares: string[];
  done: boolean;
  history: (TruthDareCard & { by: Seat; skipped: boolean })[];
  truths: string[];
  turn: Seat;
}

export type TruthDareMove =
  | { type: "draw"; kind: Kind }
  | { type: "done" }
  | { type: "skip" };

export type TruthDareView = Omit<TruthDareState, "truths" | "dares"> & {
  left: { truth: number; dare: number };
  turnOf: Seat | null;
};

const CARD_COUNTS = [6, 10, 14] as const;
const DECKS = ["sweet", "funny", "mix"] as const;

function fail(error: string): MoveResult<TruthDareState> {
  return { ok: false, error };
}

function pool(deck: TruthDareConfig["deck"], kind: "truths" | "dares") {
  const decks: TruthOrDareDeck[] = deck === "mix" ? ["sweet", "funny"] : [deck];
  return decks.flatMap((name) => TRUTH_OR_DARE[name][kind]);
}

export const truthDare: GameEngine<
  TruthDareConfig,
  TruthDareState,
  TruthDareMove,
  TruthDareView
> = {
  defaultConfig: { deck: "mix", cards: 10 },

  parseConfig(raw) {
    const { deck = "mix", cards = 10 } = (raw ?? {}) as Record<string, unknown>;
    if (!(DECKS.includes(deck as "mix") && CARD_COUNTS.includes(cards as 10))) {
      return null;
    }
    return {
      deck: deck as TruthDareConfig["deck"],
      cards: cards as TruthDareConfig["cards"],
    };
  },

  init(config, round, rng) {
    return {
      config,
      truths: rng.shuffle(pool(config.deck, "truths")),
      dares: rng.shuffle(pool(config.deck, "dares")),
      current: null,
      history: [],
      turn: round % 2 === 0 ? 0 : 1,
      done: false,
    };
  },

  parseMove(raw) {
    const { type, kind } = (raw ?? {}) as Record<string, unknown>;
    if (type === "draw" && (kind === "truth" || kind === "dare")) {
      return { type, kind };
    }
    return type === "done" || type === "skip" ? { type } : null;
  },

  applyMove(state, move, seat) {
    if (state.done) {
      return fail("That's all the cards");
    }
    if (state.turn !== seat) {
      return fail("Not your turn");
    }
    if (move.type === "draw") {
      if (state.current) {
        return fail("Finish this card first");
      }
      const list = move.kind === "truth" ? state.truths : state.dares;
      const [text, ...rest] = list;
      if (!text) {
        return fail(`No ${move.kind}s left`);
      }
      return {
        ok: true,
        state: {
          ...state,
          current: { kind: move.kind, text, by: seat },
          ...(move.kind === "truth" ? { truths: rest } : { dares: rest }),
        },
      };
    }
    if (!state.current) {
      return fail("Pick truth or dare first");
    }
    const history = [
      ...state.history,
      { ...state.current, skipped: move.type === "skip" },
    ];
    return {
      ok: true,
      state: {
        ...state,
        history,
        current: null,
        turn: otherSeat(seat),
        done: history.length >= state.config.cards,
      },
    };
  },

  turn: (state) => (state.done ? null : state.turn),
  waitingOn: () => [],
  outcome: (state) => (state.done ? { winner: null } : null),
  view(state) {
    const { truths, dares, ...rest } = state;
    return {
      ...rest,
      left: { truth: truths.length, dare: dares.length },
      turnOf: state.done ? null : state.turn,
    };
  },
};
