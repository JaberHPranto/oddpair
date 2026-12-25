"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { vibrate } from "@/lib/feedback/haptics";
import { playSound } from "@/lib/feedback/sound";
import { ErrorLine, SectionLabel, useSend, WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { BattleshipView, Shot } from "./engine";
import { FLEET, fleetProblem, GRID } from "./engine";

const CELLS = Array.from({ length: GRID * GRID }, (_, cell) => cell);
const LETTERS = "ABCDEF";

function cellName(cell: number) {
  return `${LETTERS.charAt(cell % GRID)}${Math.floor(cell / GRID) + 1}`;
}

/** A random legal fleet (UI only; the engine checks it again). */
function randomFleet(): number[][] {
  for (let attempt = 0; attempt < 500; attempt += 1) {
    const ships = FLEET.map((length) => {
      const across = Math.random() < 0.5;
      const row = Math.floor(
        Math.random() * (across ? GRID : GRID - length + 1)
      );
      const column = Math.floor(
        Math.random() * (across ? GRID - length + 1 : GRID)
      );
      return Array.from({ length }, (_, step) =>
        across ? row * GRID + column + step : (row + step) * GRID + column
      );
    });
    if (fleetProblem(ships) === null) {
      return ships;
    }
  }
  return [
    [0, 1, 2],
    [12, 18],
    [34, 35],
  ];
}

function TargetCell({
  cell,
  shot,
  revealed,
  enabled,
  onFire,
}: {
  cell: number;
  shot: Shot | undefined;
  revealed: boolean;
  enabled: boolean;
  onFire: (cell: number) => void;
}) {
  const onClick = useCallback(() => onFire(cell), [cell, onFire]);
  let state = "not tried";
  if (shot) {
    state = shot.hit ? "hit" : "miss";
  }
  return (
    <button
      aria-label={`${cellName(cell)}, ${state}`}
      className={cn(
        "border-ink flex aspect-square items-center justify-center rounded-md border-2 text-lg",
        shot?.hit ? "bg-bubblegum" : "bg-white",
        revealed && "ring-coral ring-2",
        shot && !shot.hit && "bg-paper",
        enabled && !shot && "active:bg-sun"
      )}
      disabled={!enabled || Boolean(shot)}
      onClick={onClick}
      type="button"
    >
      {shot?.hit ? "💘" : null}
      {shot && !shot.hit ? (
        <span aria-hidden="true" className="bg-ink size-1.5 rounded-full" />
      ) : null}
    </button>
  );
}

/** My grid: my hearts, and where they've fired. */
function OwnGrid({ ships, shots }: { ships: number[][]; shots: Shot[] }) {
  const mine = new Set(ships.flat());
  const fired = new Map(shots.map((shot) => [shot.cell, shot.hit]));
  return (
    <div aria-label="Your grid" className="grid grid-cols-6 gap-1" role="img">
      {CELLS.map((cell) => (
        <span
          className={cn(
            "border-ink flex aspect-square items-center justify-center rounded border-2 text-xs",
            mine.has(cell) ? "bg-bubblegum" : "bg-white"
          )}
          key={cell}
        >
          {fired.get(cell) === true ? "💥" : null}
          {fired.get(cell) === false ? (
            <span className="bg-ink size-1 rounded-full" />
          ) : null}
        </span>
      ))}
    </div>
  );
}

/** Battleship Hearts: hide three hearts, find theirs first. */
export function BattleshipBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as BattleshipView | null;
  const { send, error, pending } = useSend(onMove);
  const [fleet, setFleet] = useState<number[][] | null>(null);
  useEffect(() => {
    setFleet(randomFleet());
  }, []);
  const shuffle = useCallback(() => setFleet(randomFleet()), []);
  const hide = useCallback(
    () => fleet && send({ type: "hide", ships: fleet }),
    [fleet, send]
  );
  const fire = useCallback(
    async (cell: number) => {
      const problem = await onMove({ type: "shoot", cell });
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
  const other: 0 | 1 = seat === 0 ? 1 : 0;

  if (board.phase === "hide") {
    if (board.ready[seat]) {
      return (
        <div className="flex flex-col gap-3">
          <WaitingCard>Waiting for {names[other]} to hide theirs…</WaitingCard>
          {board.myShips ? <OwnGrid ships={board.myShips} shots={[]} /> : null}
        </div>
      );
    }
    return (
      <Card className="flex flex-col gap-3 p-4" tone="grape">
        <div className="text-center">
          <h2 className="font-heading text-xl font-extrabold">
            Hide your hearts
          </h2>
          <p className="text-sm font-semibold">
            One of 3 and two of 2. Shuffle until you like it.
          </p>
        </div>
        {fleet ? <OwnGrid ships={fleet} shots={[]} /> : null}
        <div className="flex gap-2">
          <Button className="flex-1" onClick={shuffle} tone="paper">
            Shuffle
          </Button>
          <Button
            className="flex-1"
            disabled={!fleet || pending}
            onClick={hide}
            raised
            tone="coral"
          >
            Hide them here
          </Button>
        </div>
        <ErrorLine error={error} />
      </Card>
    );
  }

  const myTurn = board.turn === seat;
  const shots = new Map(board.myShots.map((shot) => [shot.cell, shot]));
  const revealed = new Set(board.revealed.flat());
  const hits = board.myShots.filter((shot) => shot.hit).length;
  const theirHits = board.theirShots.filter((shot) => shot.hit).length;
  const total = FLEET.reduce((sum, length) => sum + length, 0);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <SectionLabel>{names[other].toUpperCase()}'S GRID</SectionLabel>
        <span className="text-sm font-extrabold">
          {hits}/{total} found
        </span>
      </div>
      <div className="border-ink bg-sky shadow-hard grid grid-cols-6 gap-1 rounded-2xl border-3 p-2">
        {CELLS.map((cell) => (
          <TargetCell
            cell={cell}
            enabled={myTurn && board.phase === "shoot"}
            key={cell}
            onFire={fire}
            revealed={revealed.has(cell)}
            shot={shots.get(cell)}
          />
        ))}
      </div>
      {board.phase === "shoot" && !myTurn ? (
        <WaitingCard>{names[other]} is aiming…</WaitingCard>
      ) : null}
      {board.phase === "shoot" && myTurn ? (
        <p className="text-center text-sm font-bold">Tap a square to fire.</p>
      ) : null}
      <div className="flex items-start gap-3">
        <div className="w-36 shrink-0">
          {board.myShips ? (
            <OwnGrid ships={board.myShips} shots={board.theirShots} />
          ) : null}
        </div>
        <p className="text-sm font-bold">
          Your hearts: {names[other]} found {theirHits} of {total}.
        </p>
      </div>
    </div>
  );
}
