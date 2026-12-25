"use client";

import { useCallback } from "react";
import type { StickerName } from "@/components/ui/sticker";
import { Sticker } from "@/components/ui/sticker";
import { cn } from "@/lib/cn";
import { vibrate } from "@/lib/feedback/haptics";
import { playSound } from "@/lib/feedback/sound";
import { WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { MemoryView } from "./engine";

function Tile({
  index,
  face,
  owner,
  enabled,
  onFlip,
}: {
  index: number;
  face: string | null;
  owner: 0 | 1 | null;
  enabled: boolean;
  onFlip: (index: number) => void;
}) {
  const onClick = useCallback(() => onFlip(index), [index, onFlip]);
  return (
    <button
      aria-label={
        face
          ? `Card ${index + 1}: ${face.replace(/-/gu, " ")}`
          : `Card ${index + 1}, face down`
      }
      className={cn(
        "border-ink flex aspect-square items-center justify-center overflow-hidden rounded-xl border-3",
        face ? "bg-white" : "bg-grape",
        owner === 0 && "ring-sky ring-4",
        owner === 1 && "ring-bubblegum ring-4"
      )}
      disabled={!enabled || face !== null}
      onClick={onClick}
      type="button"
    >
      {face ? (
        <Sticker decorative name={face as StickerName} size={72} />
      ) : (
        <span aria-hidden="true" className="font-display text-2xl text-white">
          ?
        </span>
      )}
    </button>
  );
}

/** Memory Match: flip two, keep pairs. */
export function MemoryMatchBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as MemoryView | null;
  const flip = useCallback(
    async (index: number) => {
      const problem = await onMove({ type: "flip", index });
      if (problem) {
        vibrate("error");
      } else {
        playSound("flip");
      }
    },
    [onMove]
  );
  if (!board) {
    return null;
  }
  const myTurn = board.turn === seat;
  const columns = board.cards.length > 16 ? "grid-cols-5" : "grid-cols-4";
  return (
    <div className="flex flex-col gap-4">
      <p className="font-heading text-center font-extrabold">
        <span className="bg-sky rounded-full px-2">{names[0]}</span>{" "}
        {board.scores[0]} – {board.scores[1]}{" "}
        <span className="bg-bubblegum rounded-full px-2">{names[1]}</span>
      </p>
      <div className={cn("grid gap-2", columns)}>
        {board.cards.map((card, index) => (
          <Tile
            enabled={myTurn}
            face={card.face}
            index={index}
            // biome-ignore lint/suspicious/noArrayIndexKey: card positions are fixed
            key={index}
            onFlip={flip}
            owner={card.owner}
          />
        ))}
      </div>
      {myTurn ? null : (
        <WaitingCard>{names[seat === 0 ? 1 : 0]}'s turn…</WaitingCard>
      )}
    </div>
  );
}
