"use client";

import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorLine, SectionLabel, useSend, WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { TruthDareView } from "./engine";

/** Truth or Dare: Couples. Pick, answer or do it, pass it on. */
export function TruthDareBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as TruthDareView | null;
  const { send, error, pending } = useSend(onMove);
  const truth = useCallback(
    () => send({ type: "draw", kind: "truth" }),
    [send]
  );
  const dare = useCallback(() => send({ type: "draw", kind: "dare" }), [send]);
  const done = useCallback(() => send({ type: "done" }), [send]);
  const skip = useCallback(() => send({ type: "skip" }), [send]);

  if (!board) {
    return null;
  }
  const myTurn = board.turnOf === seat;
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const { current } = board;
  const recent = board.history.slice(-4).reverse();

  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-sm font-extrabold">
        Card {Math.min(board.history.length + 1, board.config.cards)} of{" "}
        {board.config.cards}
      </p>

      {current ? (
        <Card
          className="flex min-h-48 flex-col items-center justify-center gap-3 p-5 text-center"
          shadow="lg"
          tone={current.kind === "truth" ? "sun" : "coral"}
        >
          <span className="font-display text-xl tracking-wide uppercase">
            {current.kind}
          </span>
          <p className="font-heading text-xl font-extrabold">{current.text}</p>
          <span className="text-sm font-bold">for {names[current.by]}</span>
        </Card>
      ) : null}

      {myTurn && current ? (
        <div className="flex gap-2">
          <Button
            className="flex-1"
            disabled={pending}
            onClick={skip}
            tone="paper"
          >
            Skip
          </Button>
          <Button
            className="flex-[2]"
            disabled={pending}
            onClick={done}
            raised
            tone="mint"
          >
            Done!
          </Button>
        </div>
      ) : null}

      {myTurn && !current ? (
        <div className="flex flex-col gap-3">
          <p className="font-heading text-center text-lg font-extrabold">
            Your turn, {names[seat]}. Truth or dare?
          </p>
          <div className="flex gap-3">
            <Button
              className="h-24 flex-1 text-xl"
              disabled={pending || board.left.truth === 0}
              onClick={truth}
              raised
              tone="sun"
            >
              Truth
            </Button>
            <Button
              className="h-24 flex-1 text-xl"
              disabled={pending || board.left.dare === 0}
              onClick={dare}
              raised
              tone="coral"
            >
              Dare
            </Button>
          </div>
        </div>
      ) : null}

      {!myTurn && board.turnOf !== null ? (
        <WaitingCard>
          {current
            ? `${names[other]} is on it…`
            : `${names[other]} is picking truth or dare…`}
        </WaitingCard>
      ) : null}
      <ErrorLine error={error} />

      {recent.length > 0 ? (
        <section className="flex flex-col gap-2">
          <SectionLabel>SO FAR</SectionLabel>
          <ul className="flex flex-col gap-1.5">
            {recent.map((card) => (
              <li className="text-sm font-semibold" key={card.text}>
                <span className="font-extrabold">{names[card.by]}</span> ·{" "}
                {card.kind}
                {card.skipped ? " (skipped)" : ""}: {card.text}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
