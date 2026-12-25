"use client";

import type { CSSProperties } from "react";
import { useCallback } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { vibrate } from "@/lib/feedback/haptics";
import { playSound } from "@/lib/feedback/sound";
import { WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { Picture, SlidingView } from "./engine";

const PICTURE_ART: Record<Picture, { src: string; bg: string }> = {
  highfive: { src: "/art/duo-highfive.webp", bg: "#ffcf3f" },
  faceoff: { src: "/art/duo-faceoff.webp", bg: "#5b8def" },
  cozy: { src: "/art/duo-cozy.webp", bg: "#2ec4a6" },
};

function Tile({
  tile,
  size,
  picture,
  enabled,
  onSlide,
}: {
  tile: number;
  size: number;
  picture: Picture;
  enabled: boolean;
  onSlide: (tile: number) => void;
}) {
  const onClick = useCallback(() => onSlide(tile), [onSlide, tile]);
  if (tile === 0) {
    return <span aria-hidden="true" className="rounded-lg" />;
  }
  const home = tile - 1;
  const row = Math.floor(home / size);
  const column = home % size;
  const art = PICTURE_ART[picture];
  const style: CSSProperties = {
    backgroundColor: art.bg,
    backgroundImage: `url(${art.src})`,
    backgroundRepeat: "no-repeat",
    backgroundSize: `${size * 90}% auto`,
    backgroundPosition: `${(column / (size - 1)) * 100}% ${(row / (size - 1)) * 100}%`,
  };
  return (
    <button
      aria-label={`Tile ${tile}`}
      className={cn(
        "border-ink relative aspect-square rounded-lg border-[2.5px]",
        "active:translate-y-[2px] disabled:active:translate-y-0"
      )}
      disabled={!enabled}
      onClick={onClick}
      style={style}
      type="button"
    >
      <span className="border-ink absolute top-1 left-1 rounded-md border-2 bg-white px-1 text-[11px] font-extrabold">
        {tile}
      </span>
    </button>
  );
}

/** Sliding Puzzle: put the picture back in the fewest moves. */
export function SlidingPuzzleBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as SlidingView | null;
  const slideTile = useCallback(
    async (tile: number) => {
      const problem = await onMove({ type: "slide", tile });
      if (problem) {
        vibrate("error");
      } else {
        playSound("flip");
      }
    },
    [onMove]
  );
  const giveUp = useCallback(() => onMove({ type: "giveUp" }), [onMove]);
  if (!board?.mine) {
    return null;
  }
  const { size, picture } = board.config;
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const { mine, theirs } = board;
  const finished = mine.solved || mine.stopped;
  const art = PICTURE_ART[picture];
  let theirStatus = `${theirs.moves} moves`;
  if (theirs.solved) {
    theirStatus = `solved in ${theirs.moves}`;
  } else if (theirs.stopped) {
    theirStatus = "gave up";
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm font-extrabold">
        <span>
          {names[seat]}: {mine.moves} moves
        </span>
        <span>
          {names[other]}: {theirStatus}
        </span>
      </div>
      <div
        className="border-ink shadow-hard grid gap-1 rounded-2xl border-3 bg-white p-2"
        style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
      >
        {mine.tiles.map((tile) => (
          <Tile
            enabled={!finished}
            key={tile}
            onSlide={slideTile}
            picture={picture}
            size={size}
            tile={tile}
          />
        ))}
      </div>
      {finished ? (
        <WaitingCard>
          {mine.solved ? `Solved in ${mine.moves} moves! ` : "You gave up. "}
          Waiting for {names[other]}…
        </WaitingCard>
      ) : (
        <div className="flex items-center gap-3">
          <Card className="size-20 shrink-0 overflow-hidden p-0" tone="white">
            <span
              aria-label="The finished picture"
              className="block size-full"
              role="img"
              style={{
                backgroundColor: art.bg,
                backgroundImage: `url(${art.src})`,
                backgroundRepeat: "no-repeat",
                backgroundSize: "90% auto",
                backgroundPosition: "center",
              }}
            />
          </Card>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-bold">
              Tap a tile next to the gap. Tiles go back in number order.
            </p>
            <button
              className="self-start py-2 text-sm font-bold underline"
              onClick={giveUp}
              type="button"
            >
              Give up
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
