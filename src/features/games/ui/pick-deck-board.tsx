"use client";

import { useCallback } from "react";
import { Card } from "@/components/ui/card";
import type { PickDeckView } from "../pick-deck";
import { OptionButton, SectionLabel, useSend, WaitingCard } from "./board-kit";
import type { BoardProps } from "./play/types";

/** Board for This or That and Couple Trivia: both pick, then reveal. */
export function PickDeckBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as PickDeckView<unknown> | null;
  const { send, pending } = useSend(onMove);
  const pick = useCallback(
    (option: number) => send({ type: "pick", option }),
    [send]
  );
  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const isTrivia = view.gameId === "couple-trivia";
  const last = board.history.at(-1);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-ink-soft text-sm font-bold">
        {Math.min(board.index + 1, board.total)} of {board.total}
        {isTrivia
          ? ` · ${names[0]} ${board.scores[0]} – ${board.scores[1]} ${names[1]}`
          : ""}
      </p>

      {last ? (
        <Card className="flex flex-col gap-1 p-3" shadow="sm" tone="white">
          <SectionLabel>LAST ONE</SectionLabel>
          <p className="font-bold">{last.card.prompt}</p>
          <p className="text-sm font-semibold">
            You: {last.card.options[last.picks[seat]]} · {names[other]}:{" "}
            {last.card.options[last.picks[other]]}
          </p>
          {isTrivia && last.card.answer !== undefined ? (
            <p className="text-sm font-extrabold">
              Answer: {last.card.options[last.card.answer]}
            </p>
          ) : null}
          {isTrivia ? null : (
            <p className="text-sm font-extrabold">
              {last.picks[0] === last.picks[1] ? "Same! 💛" : "Different!"}
            </p>
          )}
        </Card>
      ) : null}

      {board.card && board.myPick === null ? (
        <Card
          className="flex flex-col gap-3 p-4"
          tone={isTrivia ? "tangerine" : "bubblegum"}
        >
          <h2 className="font-heading text-center text-xl font-extrabold">
            {board.card.prompt}
          </h2>
          <div className="flex flex-col gap-2">
            {board.card.options.map((option, index) => (
              <OptionButton
                disabled={pending}
                index={index}
                key={option}
                label={option}
                onPick={pick}
              />
            ))}
          </div>
        </Card>
      ) : null}
      {board.card && board.myPick !== null ? (
        <WaitingCard>
          You picked {board.card.options[board.myPick]}. Waiting for{" "}
          {names[other]}…
        </WaitingCard>
      ) : null}
    </div>
  );
}
