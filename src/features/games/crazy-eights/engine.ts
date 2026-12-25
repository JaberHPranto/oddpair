import type { GameEngine, MoveResult, Seat } from "../engine";
import { otherSeat } from "../engine";
import type { Rng } from "../rng";

/**
 * Crazy Eights Duo: match the top card's suit or rank. Eights are wild and
 * pick the next suit. Can't play? Draw one, then play it or pass. First to
 * empty their hand wins. Stock and the other hand are never sent to clients.
 */

export const SUITS = ["S", "H", "D", "C"] as const;
export type Suit = (typeof SUITS)[number];
const RANKS = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
] as const;
/** A card is rank + suit, e.g. "10H", "8S", "QD". */
export type Card = string;

export interface CrazyEightsConfig {
  handSize: 5 | 7;
}

export interface CrazyEightsState {
  config: CrazyEightsConfig;
  discard: Card[];
  done: boolean;
  drew: boolean;
  hands: [Card[], Card[]];
  stock: Card[];
  /** Passes in a row with nothing left to draw (deadlock detection). */
  stuckPasses: number;
  suit: Suit;
  turn: Seat;
  winner: Seat | null;
}

export type CrazyEightsMove =
  | { type: "play"; card: Card; suit?: Suit }
  | { type: "draw" }
  | { type: "pass" };

export interface CrazyEightsView {
  config: CrazyEightsConfig;
  done: boolean;
  drew: boolean;
  hand: Card[];
  opponentCount: number;
  opponentHand: Card[] | null;
  playable: Card[];
  stockCount: number;
  suit: Suit;
  top: Card;
  turn: Seat | null;
  winner: Seat | null;
}

export function rankOf(card: Card) {
  return card.slice(0, -1);
}
export function suitOf(card: Card) {
  return card.slice(-1) as Suit;
}

function canPlay(state: CrazyEightsState, card: Card) {
  const top = state.discard.at(-1) as Card;
  return (
    rankOf(card) === "8" ||
    suitOf(card) === state.suit ||
    rankOf(card) === rankOf(top)
  );
}

function refill(state: CrazyEightsState, rng: Rng): CrazyEightsState {
  if (state.stock.length > 0 || state.discard.length <= 1) {
    return state;
  }
  const top = state.discard.at(-1) as Card;
  return {
    ...state,
    stock: rng.shuffle(state.discard.slice(0, -1)),
    discard: [top],
  };
}

function fail(error: string): MoveResult<CrazyEightsState> {
  return { ok: false, error };
}

function endTurn(state: CrazyEightsState): CrazyEightsState {
  return { ...state, turn: otherSeat(state.turn), drew: false };
}

function play(
  state: CrazyEightsState,
  move: Extract<CrazyEightsMove, { type: "play" }>,
  seat: Seat
) {
  const hand = state.hands[seat];
  if (!hand.includes(move.card)) {
    return fail("That card isn't in your hand");
  }
  if (!canPlay(state, move.card)) {
    return fail("Match the suit or the number");
  }
  const isEight = rankOf(move.card) === "8";
  if (isEight && !(move.suit && SUITS.includes(move.suit))) {
    return fail("Pick a suit for your eight");
  }
  const hands: CrazyEightsState["hands"] = [
    [...state.hands[0]],
    [...state.hands[1]],
  ];
  hands[seat] = hand.filter((card) => card !== move.card);
  const next: CrazyEightsState = {
    ...state,
    hands,
    discard: [...state.discard, move.card],
    suit: isEight ? (move.suit as Suit) : suitOf(move.card),
    stuckPasses: 0,
  };
  if (hands[seat].length === 0) {
    return { ok: true as const, state: { ...next, done: true, winner: seat } };
  }
  return { ok: true as const, state: endTurn(next) };
}

function finishStuck(state: CrazyEightsState): CrazyEightsState {
  const [a, b] = [state.hands[0].length, state.hands[1].length];
  let winner: Seat | null = null;
  if (a !== b) {
    winner = a < b ? 0 : 1;
  }
  return { ...state, done: true, winner };
}

export const crazyEights: GameEngine<
  CrazyEightsConfig,
  CrazyEightsState,
  CrazyEightsMove,
  CrazyEightsView
> = {
  defaultConfig: { handSize: 7 },

  parseConfig(raw) {
    const handSize = (raw as { handSize?: unknown } | null)?.handSize ?? 7;
    return handSize === 5 || handSize === 7 ? { handSize } : null;
  },

  init(config, round, rng) {
    const deck = rng.shuffle(
      SUITS.flatMap((suit) => RANKS.map((rank) => `${rank}${suit}`))
    );
    const hands: [Card[], Card[]] = [
      deck.splice(0, config.handSize),
      deck.splice(0, config.handSize),
    ];
    // The first face-up card is never an eight.
    const firstIndex = deck.findIndex((card) => rankOf(card) !== "8");
    const [top] = deck.splice(firstIndex, 1) as [Card];
    return {
      config,
      stock: deck,
      discard: [top],
      hands,
      suit: suitOf(top),
      turn: round % 2 === 0 ? 0 : 1,
      drew: false,
      stuckPasses: 0,
      winner: null,
      done: false,
    };
  },

  parseMove(raw) {
    const move = (raw ?? {}) as Record<string, unknown>;
    if (move.type === "play" && typeof move.card === "string") {
      const suit =
        typeof move.suit === "string" ? (move.suit as Suit) : undefined;
      return { type: "play", card: move.card, suit };
    }
    return move.type === "draw" || move.type === "pass"
      ? { type: move.type }
      : null;
  },

  applyMove(state, move, seat, rng) {
    if (state.done) {
      return fail("The round is over");
    }
    if (state.turn !== seat) {
      return fail("Not your turn");
    }
    if (move.type === "play") {
      return play(state, move, seat);
    }
    const refilled = refill(state, rng);
    if (move.type === "draw") {
      if (state.drew) {
        return fail("You already drew; play it or pass");
      }
      if (refilled.stock.length === 0) {
        return fail("Nothing left to draw; pass");
      }
      const [card, ...stock] = refilled.stock as [Card, ...Card[]];
      const hands: CrazyEightsState["hands"] = [
        [...refilled.hands[0]],
        [...refilled.hands[1]],
      ];
      hands[seat].push(card);
      return { ok: true, state: { ...refilled, stock, hands, drew: true } };
    }
    if (!state.drew && refilled.stock.length > 0) {
      return fail("Draw a card first");
    }
    const stuckPasses = refilled.stock.length === 0 ? state.stuckPasses + 1 : 0;
    const next = endTurn({ ...refilled, stuckPasses });
    return { ok: true, state: stuckPasses >= 2 ? finishStuck(next) : next };
  },

  turn(state) {
    return state.done ? null : state.turn;
  },
  waitingOn: () => [],
  outcome(state) {
    return state.done ? { winner: state.winner } : null;
  },

  view(state, seat, reveal) {
    const show = reveal || state.done;
    const mine = seat === null ? [] : state.hands[seat];
    const theirs = seat === null ? [] : state.hands[otherSeat(seat)];
    return {
      config: state.config,
      hand: mine,
      opponentCount: theirs.length,
      opponentHand: show ? theirs : null,
      stockCount: state.stock.length,
      top: state.discard.at(-1) as Card,
      suit: state.suit,
      turn: state.done ? null : state.turn,
      drew: state.drew,
      playable:
        seat === state.turn ? mine.filter((card) => canPlay(state, card)) : [],
      done: state.done,
      winner: state.winner,
    };
  },
};
