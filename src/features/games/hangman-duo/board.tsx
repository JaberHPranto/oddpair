"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorLine, SectionLabel, useSend, WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import {
  KEY_STYLE,
  LetterKeyboard,
  LetterTiles,
  SecretWordForm,
} from "../ui/word-kit";
import type { HangmanSide, HangmanView } from "./engine";

const NON_LETTERS = /[^a-zA-Z]/gu;

function Lives({ wrong, lives }: { wrong: number; lives: number }) {
  const left = Math.max(0, lives - wrong);
  return (
    <span
      aria-label={`${left} of ${lives} lives left`}
      className="flex gap-0.5"
      role="img"
    >
      {Array.from({ length: lives }, (_, index) => (
        <span
          aria-hidden="true"
          className={index < left ? "" : "opacity-25 grayscale"}
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed count
          key={index}
        >
          ❤️
        </span>
      ))}
    </span>
  );
}

function SideCard({
  title,
  side,
  lives,
  tone,
}: {
  title: string;
  side: HangmanSide;
  lives: number;
  tone: "white" | "paper";
}) {
  return (
    <Card className="flex flex-col gap-2 p-3" tone={tone}>
      <div className="flex items-center justify-between">
        <SectionLabel>{title}</SectionLabel>
        <Lives lives={lives} wrong={side.wrong} />
      </div>
      <div className="flex flex-wrap">
        <LetterTiles letters={side.pattern} size="sm" />
      </div>
      {side.guessed.length > 0 ? (
        <p className="text-ink-soft text-xs font-bold uppercase">
          Tried: {side.guessed.join(" ")}
        </p>
      ) : null}
    </Card>
  );
}

/** Hangman Duo: hide a word, uncover theirs before you run out of hearts. */
export function HangmanDuoBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as HangmanView | null;
  const { send, error, pending } = useSend(onMove);
  const [solve, setSolve] = useState("");

  const setSecret = useCallback(
    (word: string) => send({ type: "secret", word }),
    [send]
  );
  const guessLetter = useCallback(
    (letter: string) => send({ type: "letter", letter }),
    [send]
  );
  const onSolveChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setSolve(event.target.value.replace(NON_LETTERS, "").slice(0, 12));
  }, []);
  const submitSolve = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      if (await send({ type: "solve", word: solve })) {
        setSolve("");
      }
    },
    [send, solve]
  );
  const isUsed = useCallback(
    (letter: string) =>
      pending || (board?.mine.guessed.includes(letter) ?? true),
    [board, pending]
  );
  const toneOf = useCallback(
    (letter: string) => {
      if (!board?.mine.guessed.includes(letter)) {
        return "bg-white";
      }
      return board.mine.pattern.includes(letter)
        ? KEY_STYLE.hit
        : KEY_STYLE.miss;
    },
    [board]
  );

  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const { lives } = board.config;

  if (board.phase === "secrets") {
    return board.secretsSet[seat] ? (
      <WaitingCard>
        Your word is <span className="uppercase">{board.mySecret}</span>.
        Waiting for {names[other]} to pick theirs…
      </WaitingCard>
    ) : (
      <SecretWordForm
        error={error}
        hint={`4 to 12 letters. ${names[other]} can't see it.`}
        max={12}
        min={4}
        onSubmit={setSecret}
        pending={pending}
        title="Hide a word"
      />
    );
  }

  const myTurn = board.turn === seat;
  return (
    <div className="flex flex-col gap-3">
      <SideCard
        lives={lives}
        side={board.mine}
        title={`${names[other].toUpperCase()}'S WORD`}
        tone="white"
      />
      <SideCard
        lives={lives}
        side={board.theirs}
        title={`YOUR WORD${board.mySecret ? ` · ${board.mySecret.toUpperCase()}` : ""}`}
        tone="paper"
      />
      {board.phase === "guessing" && myTurn ? (
        <Card className="flex flex-col gap-3 p-3" tone="sky">
          <LetterKeyboard
            isDisabled={isUsed}
            onPress={guessLetter}
            toneOf={toneOf}
          />
          <form className="flex gap-2" onSubmit={submitSolve}>
            <input
              aria-label="Solve the whole word"
              autoCapitalize="none"
              autoComplete="off"
              className="border-ink font-heading h-11 min-w-0 flex-1 rounded-full border-3 bg-white px-4 font-bold uppercase outline-none"
              onChange={onSolveChange}
              placeholder="Know it?"
              value={solve}
            />
            <Button
              disabled={solve.length < 4 || pending}
              tone="coral"
              type="submit"
            >
              Solve
            </Button>
          </form>
          <p className="text-xs font-bold">A wrong solve costs a heart.</p>
          <ErrorLine error={error} />
        </Card>
      ) : null}
      {board.phase === "guessing" && !myTurn ? (
        <WaitingCard>{names[other]}'s turn…</WaitingCard>
      ) : null}
    </div>
  );
}
