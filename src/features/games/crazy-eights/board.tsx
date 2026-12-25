"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { ErrorLine, SectionLabel, useSend, WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { CrazyEightsView, Card as PlayingCard, Suit } from "./engine";
import { rankOf, SUITS, suitOf } from "./engine";

const SUIT_GLYPH: Record<Suit, string> = { S: "♠", H: "♥", D: "♦", C: "♣" };
const SUIT_NAME: Record<Suit, string> = {
  S: "spades",
  H: "hearts",
  D: "diamonds",
  C: "clubs",
};
const RED = new Set<Suit>(["H", "D"]);

function CardFace({
  card,
  big,
  playable,
  onTap,
}: {
  card: PlayingCard;
  big?: boolean;
  playable?: boolean;
  onTap?: (card: PlayingCard) => void;
}) {
  const suit = suitOf(card);
  const onClick = useCallback(() => onTap?.(card), [card, onTap]);
  const face = (
    <span
      className={cn(
        "flex flex-col items-center leading-none",
        RED.has(suit) ? "text-coral-text" : "text-ink"
      )}
    >
      <span className={cn("font-display", big ? "text-4xl" : "text-xl")}>
        {rankOf(card)}
      </span>
      <span className={big ? "text-3xl" : "text-lg"}>{SUIT_GLYPH[suit]}</span>
      <span className="sr-only">
        {rankOf(card)} of {SUIT_NAME[suit]}
      </span>
    </span>
  );
  const base = cn(
    "border-ink flex shrink-0 items-center justify-center rounded-xl border-3 bg-white",
    big ? "h-32 w-24" : "h-20 w-14"
  );
  if (!onTap) {
    return <span className={base}>{face}</span>;
  }
  return (
    <button
      className={cn(
        base,
        playable ? "shadow-hard-sm -translate-y-1" : "opacity-50"
      )}
      disabled={!playable}
      onClick={onClick}
      type="button"
    >
      {face}
    </button>
  );
}

function SuitPicker({ onPick }: { onPick: (suit: Suit) => void }) {
  return (
    <Card className="flex flex-col gap-2 p-3" tone="sun">
      <SectionLabel>EIGHT! PICK THE NEXT SUIT</SectionLabel>
      <div className="grid grid-cols-4 gap-2">
        {SUITS.map((suit) => (
          <SuitButton key={suit} onPick={onPick} suit={suit} />
        ))}
      </div>
    </Card>
  );
}

function SuitButton({
  suit,
  onPick,
}: {
  suit: Suit;
  onPick: (suit: Suit) => void;
}) {
  const onClick = useCallback(() => onPick(suit), [onPick, suit]);
  return (
    <button
      aria-label={SUIT_NAME[suit]}
      className={cn(
        "border-ink h-14 rounded-xl border-3 bg-white text-3xl",
        RED.has(suit) && "text-coral-text"
      )}
      onClick={onClick}
      type="button"
    >
      {SUIT_GLYPH[suit]}
    </button>
  );
}

/** Crazy Eights Duo: match suit or rank, eights are wild. */
export function CrazyEightsBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as CrazyEightsView | null;
  const { send, error, pending } = useSend(onMove);
  const [eight, setEight] = useState<PlayingCard | null>(null);

  const tapCard = useCallback(
    (card: PlayingCard) => {
      if (rankOf(card) === "8") {
        setEight(card);
        return;
      }
      send({ type: "play", card });
    },
    [send]
  );
  const pickSuit = useCallback(
    (suit: Suit) => {
      if (eight) {
        send({ type: "play", card: eight, suit });
      }
      setEight(null);
    },
    [eight, send]
  );
  const draw = useCallback(() => send({ type: "draw" }), [send]);
  const pass = useCallback(() => send({ type: "pass" }), [send]);

  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const myTurn = board.turn === seat;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-bold">
        {names[other]}: {board.opponentCount} card
        {board.opponentCount === 1 ? "" : "s"}
      </p>
      <div className="flex items-center justify-center gap-6">
        <div className="flex flex-col items-center gap-1">
          <span className="border-ink bg-grape flex h-32 w-24 items-center justify-center rounded-xl border-3">
            <span className="font-display text-2xl text-white">
              {board.stockCount}
            </span>
          </span>
          <span className="text-xs font-extrabold">STOCK</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <CardFace big card={board.top} />
          <span
            className={cn(
              "text-xs font-extrabold",
              RED.has(board.suit) && "text-coral-text"
            )}
          >
            NOW: {SUIT_GLYPH[board.suit]} {SUIT_NAME[board.suit].toUpperCase()}
          </span>
        </div>
      </div>

      {eight ? <SuitPicker onPick={pickSuit} /> : null}

      <section aria-label="Your hand" className="flex flex-col gap-2">
        <SectionLabel>YOUR HAND</SectionLabel>
        <div className="flex gap-1.5 overflow-x-auto pt-2 pb-1">
          {board.hand.map((card) => (
            <CardFace
              card={card}
              key={card}
              onTap={tapCard}
              playable={myTurn && !pending && board.playable.includes(card)}
            />
          ))}
        </div>
      </section>
      <ErrorLine error={error} />

      {myTurn ? (
        <div className="flex gap-2">
          <Button
            className="flex-1"
            disabled={pending || board.drew || board.stockCount === 0}
            onClick={draw}
            tone="paper"
          >
            Draw a card
          </Button>
          <Button
            className="flex-1"
            disabled={pending || !(board.drew || board.stockCount === 0)}
            onClick={pass}
            tone="paper"
          >
            Pass
          </Button>
        </div>
      ) : (
        <WaitingCard>{names[other]}'s turn…</WaitingCard>
      )}
    </div>
  );
}
