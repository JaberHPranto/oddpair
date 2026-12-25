import type { GameEngine, MoveResult, Seat } from "./engine";
import type { Rng } from "./rng";

/**
 * Shared engine for "both pick an option per card" games (This or That,
 * Couple Trivia). Each card is answered by both players at once; the other
 * player's pick (and the right answer, if any) stay hidden until both picked.
 */

export interface PickCard {
  answer?: number;
  options: readonly string[];
  prompt: string;
}

export interface PickDeckState<Config> {
  /** Indexes into the deck, chosen by the seeded shuffle. */
  cards: number[];
  config: Config;
  index: number;
  picks: [(number | null)[], (number | null)[]];
}

export interface PickDeckMove {
  option: number;
  type: "pick";
}

export interface PickDeckView<Config> {
  agreed: number;
  card: PickCard | null;
  config: Config;
  done: boolean;
  /** Revealed per card once both picked (and for every card at the end). */
  history: { card: PickCard; picks: [number, number] }[];
  index: number;
  myPick: number | null;
  scores: [number, number];
  total: number;
  waitingOnOther: boolean;
}

interface Options<Config> {
  count: (config: Config) => number;
  deck: (config: Config) => readonly PickCard[];
  defaultConfig: Config;
  parseConfig: (raw: unknown) => Config | null;
  /** "correct": a point per right answer, highest wins. "agree": no winner. */
  scoring: "correct" | "agree";
}

/** Cards added by the server from admin questions (`config.extra`). */
function extraCards(config: unknown): PickCard[] {
  const extra = (config as { extra?: unknown } | null)?.extra;
  if (!Array.isArray(extra)) {
    return [];
  }
  return extra.filter(
    (card): card is PickCard =>
      typeof card?.prompt === "string" &&
      Array.isArray(card.options) &&
      card.options.every((o: unknown) => typeof o === "string")
  );
}

export function createPickDeckEngine<Config>(
  options: Options<Config>
): GameEngine<
  Config,
  PickDeckState<Config>,
  PickDeckMove,
  PickDeckView<Config>
> {
  const fullDeck = (config: Config) => [
    ...options.deck(config),
    ...extraCards(config),
  ];
  const cardAt = (state: PickDeckState<Config>, index: number) =>
    fullDeck(state.config)[state.cards[index] as number] as PickCard;
  const done = (state: PickDeckState<Config>) =>
    state.index >= state.cards.length;

  function scores(state: PickDeckState<Config>): [number, number] {
    const result: [number, number] = [0, 0];
    for (let index = 0; index < state.index; index += 1) {
      const card = cardAt(state, index);
      for (const seat of [0, 1] as const) {
        if (
          card.answer !== undefined &&
          state.picks[seat][index] === card.answer
        ) {
          result[seat] += 1;
        }
      }
    }
    return result;
  }

  function agreed(state: PickDeckState<Config>) {
    let count = 0;
    for (let index = 0; index < state.index; index += 1) {
      if (state.picks[0][index] === state.picks[1][index]) {
        count += 1;
      }
    }
    return count;
  }

  return {
    defaultConfig: options.defaultConfig,
    parseConfig: options.parseConfig,

    init(config, _round, rng: Rng) {
      const deck = fullDeck(config);
      const order = rng.shuffle(deck.map((_, index) => index));
      const cards = order.slice(
        0,
        Math.min(options.count(config), deck.length)
      );
      return {
        config,
        cards,
        index: 0,
        picks: [cards.map(() => null), cards.map(() => null)],
      };
    },

    parseMove(raw) {
      const { type, option } = (raw ?? {}) as Record<string, unknown>;
      return type === "pick" && Number.isInteger(option)
        ? { type, option: option as number }
        : null;
    },

    applyMove(state, move, seat): MoveResult<PickDeckState<Config>> {
      if (done(state)) {
        return { ok: false, error: "The round is over" };
      }
      const card = cardAt(state, state.index);
      if (move.option < 0 || move.option >= card.options.length) {
        return { ok: false, error: "Pick one of the options" };
      }
      if (state.picks[seat][state.index] !== null) {
        return { ok: false, error: "You already picked" };
      }
      const picks: PickDeckState<Config>["picks"] = [
        [...state.picks[0]],
        [...state.picks[1]],
      ];
      picks[seat][state.index] = move.option;
      const bothPicked =
        picks[0][state.index] !== null && picks[1][state.index] !== null;
      return {
        ok: true,
        state: {
          ...state,
          picks,
          index: bothPicked ? state.index + 1 : state.index,
        },
      };
    },

    turn(state) {
      return done(state) ? null : "both";
    },

    waitingOn(state) {
      return done(state)
        ? []
        : ([0, 1] as const).filter(
            (seat) => state.picks[seat][state.index] === null
          );
    },

    outcome(state) {
      if (!done(state)) {
        return null;
      }
      if (options.scoring === "agree") {
        return { winner: null };
      }
      const [a, b] = scores(state);
      let winner: Seat | null = null;
      if (a !== b) {
        winner = a > b ? 0 : 1;
      }
      return { winner };
    },

    view(state, seat) {
      const finished = done(state);
      const history = Array.from({ length: state.index }, (_, index) => ({
        card: cardAt(state, index),
        picks: [state.picks[0][index], state.picks[1][index]] as [
          number,
          number,
        ],
      }));
      const current = finished ? null : cardAt(state, state.index);
      // Never send the right answer for the card still being played.
      const card = current
        ? { prompt: current.prompt, options: current.options }
        : null;
      const myPick =
        seat === null || finished
          ? null
          : (state.picks[seat][state.index] ?? null);
      return {
        config: state.config,
        index: state.index,
        total: state.cards.length,
        card,
        myPick,
        history,
        waitingOnOther: myPick !== null,
        scores: scores(state),
        agreed: agreed(state),
        done: finished,
      };
    },
  };
}
