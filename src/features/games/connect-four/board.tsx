"use client";

import { useCallback } from "react";
import { cn } from "@/lib/cn";
import { vibrate } from "@/lib/feedback/haptics";
import { playSound } from "@/lib/feedback/sound";
import { WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { Cell, ConnectFourView } from "./engine";
import { COLUMNS, ROWS } from "./engine";

const DISC: Record<0 | 1, string> = { 0: "bg-sky", 1: "bg-bubblegum" };
const COLUMN_IDS = Array.from({ length: COLUMNS }, (_, column) => column);

function Column({
  column,
  cells,
  names,
  enabled,
  winLine,
  lastDrop,
  onDrop,
}: {
  column: number;
  cells: Cell[];
  names: [string, string];
  enabled: boolean;
  winLine: number[] | null;
  lastDrop: number | null;
  onDrop: (column: number) => void;
}) {
  const onClick = useCallback(() => onDrop(column), [column, onDrop]);
  const slots = Array.from(
    { length: ROWS },
    (_, row) => row * COLUMNS + column
  );
  const filled = slots.filter((index) => cells[index] !== null).length;
  return (
    <button
      aria-label={`Column ${column + 1}, ${filled} of ${ROWS} filled`}
      className="flex flex-1 flex-col gap-1 rounded-lg p-0.5 enabled:hover:bg-white/40 disabled:cursor-default"
      disabled={!enabled || filled === ROWS}
      onClick={onClick}
      type="button"
    >
      {slots.map((index) => {
        const owner = cells[index];
        return (
          <span
            className={cn(
              "border-ink aspect-square w-full rounded-full border-[2.5px]",
              owner === null || owner === undefined ? "bg-paper" : DISC[owner],
              winLine?.includes(index) && "ring-ink ring-4",
              index === lastDrop && "outline-coral outline-2 outline-offset-1"
            )}
            key={index}
            title={
              owner === null || owner === undefined ? undefined : names[owner]
            }
          />
        );
      })}
    </button>
  );
}

/** Connect Four: tap a column to drop a disc. */
export function ConnectFourBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as ConnectFourView | null;
  const drop = useCallback(
    async (column: number) => {
      const problem = await onMove({ type: "drop", column });
      if (problem) {
        vibrate("error");
      } else {
        playSound("tap");
      }
    },
    [onMove]
  );
  if (!board) {
    return null;
  }
  const myTurn = board.turnOf === seat;
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  return (
    <div className="flex flex-col gap-4">
      <p className="font-heading flex items-center justify-center gap-3 font-extrabold">
        <span className="flex items-center gap-1.5">
          <span className="bg-sky border-ink size-4 rounded-full border-2" />
          {names[0]}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bg-bubblegum border-ink size-4 rounded-full border-2" />
          {names[1]}
        </span>
      </p>
      <div className="border-ink bg-grape shadow-hard flex gap-1 rounded-2xl border-3 p-2">
        {COLUMN_IDS.map((column) => (
          <Column
            cells={board.cells}
            column={column}
            enabled={myTurn}
            key={column}
            lastDrop={board.lastDrop}
            names={names}
            onDrop={drop}
            winLine={board.winLine}
          />
        ))}
      </div>
      {myTurn || board.done ? null : (
        <WaitingCard>{names[other]}'s turn…</WaitingCard>
      )}
      {myTurn ? (
        <p className="text-center text-sm font-bold">Tap a column to drop.</p>
      ) : null}
    </div>
  );
}
