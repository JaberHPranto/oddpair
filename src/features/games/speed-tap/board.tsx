"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { vibrate } from "@/lib/feedback/haptics";
import { playSound } from "@/lib/feedback/sound";
import { WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { SpeedTapView } from "./engine";
import { FALSE_START } from "./engine";

type Stage = "ready" | "waiting" | "go" | "sent";

function formatTime(ms: number) {
  return ms === FALSE_START ? "too soon" : `${ms} ms`;
}

/** Speed Tap: wait for green, then tap. This phone times its own player. */
export function SpeedTapBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as SpeedTapView | null;
  const [stage, setStage] = useState<Stage>("ready");
  const greenAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const round = board?.round ?? 0;

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new round (or seat on one phone) resets the pad
  useEffect(() => {
    setStage("ready");
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, [round, seat]);

  const submit = useCallback(
    async (ms: number) => {
      setStage("sent");
      const problem = await onMove({ type: "tap", ms });
      if (problem) {
        vibrate("error");
        setStage("ready");
      }
    },
    [onMove]
  );

  const press = useCallback(() => {
    if (!board) {
      return;
    }
    if (stage === "ready") {
      setStage("waiting");
      timer.current = setTimeout(() => {
        greenAt.current = performance.now();
        setStage("go");
        vibrate("yourTurn");
      }, board.delay);
      return;
    }
    if (stage === "waiting") {
      if (timer.current) {
        clearTimeout(timer.current);
      }
      vibrate("error");
      submit(FALSE_START);
      return;
    }
    if (stage === "go") {
      playSound("tap");
      submit(Math.round(performance.now() - greenAt.current));
    }
  }, [board, stage, submit]);

  // Pointer down is quicker than click; keyboards use Space or Enter.
  const onKey = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        press();
      }
    },
    [press]
  );

  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const waitingForThem = board.mine !== null;

  const pad = {
    ready: {
      tone: "bg-sun",
      title: "Tap to start",
      note: "Then wait for green.",
    },
    waiting: { tone: "bg-coral", title: "Wait…", note: "Don't tap yet!" },
    go: { tone: "bg-mint", title: "TAP!", note: "Now!" },
    sent: { tone: "bg-paper", title: "Sent", note: "" },
  }[stage];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-1">
        <span className="text-xs font-extrabold tracking-[0.15em]">
          ROUND {Math.min(round + 1, board.config.rounds)} OF{" "}
          {board.config.rounds}
        </span>
        <p className="font-heading text-center font-extrabold">
          <span className="bg-sky rounded-full px-2">{names[0]}</span>{" "}
          {board.scores[0]} – {board.scores[1]}{" "}
          <span className="bg-bubblegum rounded-full px-2">{names[1]}</span>
        </p>
      </div>

      {waitingForThem ? (
        <WaitingCard>
          You: {formatTime(board.mine as number)}. Waiting for {names[other]}…
        </WaitingCard>
      ) : (
        <button
          aria-live="assertive"
          className={cn(
            "border-ink shadow-hard flex h-72 w-full touch-manipulation flex-col items-center justify-center gap-2 rounded-3xl border-3 select-none",
            pad.tone
          )}
          disabled={stage === "sent"}
          onKeyDown={onKey}
          onPointerDown={press}
          type="button"
        >
          <span className="font-display text-5xl">{pad.title}</span>
          <span className="font-heading font-extrabold">
            {names[seat]} · {pad.note}
          </span>
        </button>
      )}

      {board.finished.length > 0 ? (
        <Card className="p-3" tone="white">
          <ol className="flex flex-col gap-1 text-sm font-bold">
            {board.finished.map(([a, b], index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: rounds are append-only
              <li className="flex justify-between" key={index}>
                <span>Round {index + 1}</span>
                <span>
                  {names[0]} {formatTime(a)} · {names[1]} {formatTime(b)}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      ) : null}
    </div>
  );
}
