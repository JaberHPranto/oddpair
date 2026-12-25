"use client";

import { useQuery } from "convex/react";
import type { Route } from "next";
import Link from "next/link";
import type { ChangeEvent } from "react";
import { useCallback, useMemo, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { getGame } from "../catalog";
import { replayState } from "../replay";
import { BOARDS } from "./boards";
import type { SessionView } from "./play/types";

const noMove = () => Promise.resolve(null);

function Live({ sessionId }: { sessionId: Id<"sessions"> }) {
  const data = useQuery(api.sessions.replay, { sessionId });
  const [step, setStep] = useState<number | null>(null);
  const total = data?.moves.length ?? 0;
  const current = step ?? total;

  const replayed = useMemo(
    () =>
      data
        ? replayState(data.gameId, data.config, data.seed, data.moves, current)
        : null,
    [current, data]
  );
  const onSlide = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setStep(Number(event.target.value)),
    []
  );
  const back = useCallback(() => setStep(Math.max(0, current - 1)), [current]);
  const next = useCallback(
    () => setStep(Math.min(total, current + 1)),
    [current, total]
  );

  if (data === undefined) {
    return <p className="mt-10 text-center font-bold">Loading replay…</p>;
  }
  const Board = BOARDS[data.gameId];
  const seat = data.mySeat as 0 | 1;
  const name = (index: 0 | 1) => {
    const player = data.players[index];
    if (!player) {
      return index === 0 ? "Player 1" : "Player 2";
    }
    return player.kind === "guest"
      ? (player.displayName ?? "Guest")
      : `@${player.displayName}`;
  };
  const names: [string, string] = [name(0), name(1)];
  const board = replayed
    ? replayed.engine.view(replayed.state, seat, true)
    : null;
  // Boards only read these fields; the rest of a live view isn't needed.
  const view = {
    gameId: data.gameId,
    mode: data.mode,
    board,
    mySeat: seat,
  } as unknown as SessionView;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <Link
          className="font-heading -ml-2 flex size-11 items-center justify-center text-xl font-extrabold"
          href={"/play" as Route}
        >
          ←
        </Link>
        <span className="font-heading font-extrabold">
          Replay · {getGame(data.gameId).name}
        </span>
        <span className="text-xs font-extrabold">
          R{(replayed?.round ?? 0) + 1}
        </span>
      </header>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-extrabold tracking-[0.15em]">
          MOVE {current} OF {total}
        </span>
        <input
          className="accent-ink"
          max={total}
          min={0}
          onChange={onSlide}
          type="range"
          value={current}
        />
      </label>
      <div className="flex gap-2">
        <Button
          className="flex-1"
          disabled={current === 0}
          onClick={back}
          tone="paper"
        >
          ‹ Back
        </Button>
        <Button
          className="flex-1"
          disabled={current === total}
          onClick={next}
          tone="paper"
        >
          Next ›
        </Button>
      </div>
      {/* Read-only: the board is inert, so nothing can be played here. */}
      <div inert>
        {Board && board ? (
          <Board names={names} onMove={noMove} seat={seat} view={view} />
        ) : null}
      </div>
    </div>
  );
}

/** Step through a finished game move by move. */
export function ReplayScreen({ sessionId }: { sessionId: string }) {
  return hasBackend ? (
    <Live sessionId={sessionId as Id<"sessions">} />
  ) : (
    <p>Needs the backend.</p>
  );
}
