"use client";

import { useCallback } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import {
  ErrorLine,
  NumberEntry,
  SectionLabel,
  useSend,
  WaitingCard,
} from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { HigherLowerView, HLGuess } from "./engine";

const HINT_TEXT = {
  higher: "Higher ↑",
  lower: "Lower ↓",
  correct: "Got it!",
} as const;

function Guesses({ guesses, title }: { guesses: HLGuess[]; title: string }) {
  if (guesses.length === 0) {
    return null;
  }
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <SectionLabel>{title}</SectionLabel>
      <ol className="flex flex-wrap gap-2">
        {guesses.map((guess, index) => (
          <li
            className={cn(
              "border-ink font-heading rounded-full border-3 px-3 py-1 font-extrabold",
              guess.hint === "correct" ? "bg-mint" : "bg-white"
            )}
            // biome-ignore lint/suspicious/noArrayIndexKey: append-only list
            key={index}
          >
            {guess.value} · {HINT_TEXT[guess.hint]}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Higher or Lower: pick a number, then hunt theirs down with hints. */
export function HigherLowerBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as HigherLowerView | null;
  const { send, error, pending } = useSend(onMove);
  const setSecret = useCallback(
    (value: number) => send({ type: "secret", value }),
    [send]
  );
  const guess = useCallback(
    (value: number) => send({ type: "guess", value }),
    [send]
  );
  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const { max } = board.config;

  if (board.phase === "secrets") {
    if (board.secretsSet[seat]) {
      return (
        <WaitingCard>
          Your number is {board.mySecret}. Waiting for {names[other]}…
        </WaitingCard>
      );
    }
    return (
      <Card className="flex flex-col gap-3 p-4" tone="grape">
        <h2 className="font-heading text-center text-xl font-extrabold">
          Pick your secret number
        </h2>
        <p className="text-center text-sm font-semibold">
          From 1 to {max}. {names[other]} can't see it.
        </p>
        <NumberEntry
          label="Lock it in"
          max={max}
          onSubmit={setSecret}
          pending={pending}
        />
        <ErrorLine error={error} />
      </Card>
    );
  }

  const myTurn = board.turnOf === seat;
  const solved = board.guesses[seat].some((entry) => entry.hint === "correct");
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-bold">Your number: {board.mySecret}</p>
      <Guesses guesses={board.guesses[seat]} title="YOUR GUESSES" />
      <Guesses
        guesses={board.guesses[other]}
        title={`${names[other].toUpperCase()}'S GUESSES`}
      />
      {myTurn && !solved ? (
        <Card className="flex flex-col gap-3 p-4" tone="sky">
          <p className="font-heading text-center text-lg font-extrabold">
            It's between {board.range[0]} and {board.range[1]}
          </p>
          <NumberEntry
            label="Guess"
            max={board.range[1]}
            min={board.range[0]}
            onSubmit={guess}
            pending={pending}
          />
          <ErrorLine error={error} />
        </Card>
      ) : (
        <WaitingCard>
          {solved
            ? `You got it! ${names[other]} is still guessing…`
            : `${names[other]}'s turn…`}
        </WaitingCard>
      )}
    </div>
  );
}
