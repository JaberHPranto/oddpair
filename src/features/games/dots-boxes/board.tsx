"use client";

import type { CSSProperties, ReactNode } from "react";
import { useCallback } from "react";
import { cn } from "@/lib/cn";
import { vibrate } from "@/lib/feedback/haptics";
import { playSound } from "@/lib/feedback/sound";
import { WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { DotsBoxesView } from "./engine";

const SEAT_BG: Record<0 | 1, string> = { 0: "bg-sky", 1: "bg-bubblegum" };

function LineButton({
  kind,
  index,
  owner,
  last,
  enabled,
  label,
  onDraw,
}: {
  kind: "h" | "v";
  index: number;
  owner: 0 | 1 | null;
  last: boolean;
  enabled: boolean;
  label: string;
  onDraw: (kind: "h" | "v", index: number) => void;
}) {
  const onClick = useCallback(() => onDraw(kind, index), [index, kind, onDraw]);
  return (
    <button
      aria-label={owner === null ? label : `${label}, drawn`}
      className={cn(
        // The ::before layer widens the tap area past the thin line.
        "group relative flex items-center justify-center before:absolute before:content-['']",
        kind === "h"
          ? "before:inset-x-0 before:-inset-y-3"
          : "before:-inset-x-3 before:inset-y-0"
      )}
      disabled={!enabled || owner !== null}
      onClick={onClick}
      type="button"
    >
      <span
        className={cn(
          "rounded-full",
          kind === "h" ? "h-1.5 w-full" : "h-full w-1.5",
          owner === null
            ? "bg-ink/10 group-enabled:group-hover:bg-ink/40"
            : "bg-ink",
          last && "ring-coral ring-2"
        )}
      />
    </button>
  );
}

/** One slot of the (2n+1)² grid: a dot, a line or a box. */
function GridCell({
  board,
  r,
  c,
  enabled,
  names,
  onDraw,
}: {
  board: DotsBoxesView;
  r: number;
  c: number;
  enabled: boolean;
  names: [string, string];
  onDraw: (kind: "h" | "v", index: number) => void;
}) {
  const { size } = board.config;
  if (r % 2 === 0 && c % 2 === 0) {
    return <span aria-hidden="true" className="bg-ink size-3.5 rounded-full" />;
  }
  if (r % 2 === 0 || c % 2 === 0) {
    const kind = r % 2 === 0 ? "h" : "v";
    const index =
      kind === "h"
        ? (r / 2) * size + (c - 1) / 2
        : ((r - 1) / 2) * (size + 1) + c / 2;
    const label =
      kind === "h"
        ? `Line across, row ${r / 2 + 1}, gap ${(c - 1) / 2 + 1}`
        : `Line down, column ${c / 2 + 1}, gap ${(r - 1) / 2 + 1}`;
    return (
      <LineButton
        enabled={enabled}
        index={index}
        kind={kind}
        label={label}
        last={board.last?.kind === kind && board.last.index === index}
        onDraw={onDraw}
        owner={board[kind][index] ?? null}
      />
    );
  }
  const owner = board.boxes[((r - 1) / 2) * size + (c - 1) / 2] ?? null;
  return (
    <span
      className={cn(
        "m-1 flex items-center justify-center rounded-md text-xs font-extrabold",
        owner === null ? "bg-transparent" : SEAT_BG[owner]
      )}
    >
      {owner === null ? null : <span className="sr-only">{names[owner]}</span>}
    </span>
  );
}

/** Dots and Boxes: draw lines, close boxes, draw again. */
export function DotsBoxesBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as DotsBoxesView | null;
  const draw = useCallback(
    async (kind: "h" | "v", index: number) => {
      const problem = await onMove({ type: "line", kind, index });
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
  const { size } = board.config;
  const myTurn = board.turnOf === seat;
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const tracks = `repeat(${size}, 14px 1fr) 14px`;
  const style: CSSProperties = {
    gridTemplateColumns: tracks,
    gridTemplateRows: tracks,
  };

  const cells: ReactNode[] = [];
  for (let r = 0; r <= size * 2; r += 1) {
    for (let c = 0; c <= size * 2; c += 1) {
      cells.push(
        <GridCell
          board={board}
          c={c}
          enabled={myTurn}
          key={`${r}-${c}`}
          names={names}
          onDraw={draw}
          r={r}
        />
      );
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="font-heading text-center font-extrabold">
        <span className="bg-sky rounded-full px-2">{names[0]}</span>{" "}
        {board.scores[0]} – {board.scores[1]}{" "}
        <span className="bg-bubblegum rounded-full px-2">{names[1]}</span>
      </p>
      <div
        className="border-ink shadow-hard grid aspect-square w-full rounded-2xl border-3 bg-white p-3"
        style={style}
      >
        {cells}
      </div>
      {myTurn || board.done ? null : (
        <WaitingCard>{names[other]}'s turn…</WaitingCard>
      )}
      {myTurn ? (
        <p className="text-center text-sm font-bold">
          Draw a line. Close a box to go again.
        </p>
      ) : null}
    </div>
  );
}
