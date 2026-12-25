"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorLine, useSend, WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import {
  GuessRows,
  KEY_STYLE,
  LetterKeyboard,
  LetterTiles,
  letterMarks,
  MarkLegend,
  SecretWordForm,
} from "../ui/word-kit";
import type { SecretWordView } from "./engine";

const NON_LETTERS = /[^a-zA-Z]/gu;

/** Secret Word Duel: guess their hidden word before they guess yours. */
export function SecretWordBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as SecretWordView | null;
  const { send, error, pending } = useSend(onMove);
  const [entry, setEntry] = useState("");
  const length = board?.config.length ?? 5;
  const marks = useMemo(
    () => letterMarks(board?.guesses[seat] ?? []),
    [board, seat]
  );

  const setSecret = useCallback(
    (word: string) => send({ type: "secret", word }),
    [send]
  );
  const onChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setEntry(
        event.target.value
          .replace(NON_LETTERS, "")
          .toLowerCase()
          .slice(0, length)
      );
    },
    [length]
  );
  const type = useCallback(
    (letter: string) =>
      setEntry((current) => (current + letter).slice(0, length)),
    [length]
  );
  const erase = useCallback(
    () => setEntry((current) => current.slice(0, -1)),
    []
  );
  const submit = useCallback(
    async (event?: FormEvent) => {
      event?.preventDefault();
      if (await send({ type: "guess", word: entry })) {
        setEntry("");
      }
    },
    [entry, send]
  );
  const toneOf = useCallback(
    (letter: string) => {
      const mark = marks.get(letter);
      return mark ? KEY_STYLE[mark] : "bg-white";
    },
    [marks]
  );
  const never = useCallback(() => pending, [pending]);

  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;

  if (board.phase === "secrets") {
    return board.secretsSet[seat] ? (
      <WaitingCard>
        Your word is <span className="uppercase">{board.mySecret}</span>.
        Waiting for {names[other]} to pick theirs…
      </WaitingCard>
    ) : (
      <SecretWordForm
        error={error}
        hint={`Exactly ${length} letters. ${names[other]} can't see it.`}
        max={length}
        min={length}
        onSubmit={setSecret}
        pending={pending}
        title="Hide a word"
      />
    );
  }

  const myTurn = board.turn === seat;
  const left = board.config.maxGuesses - board.guesses[seat].length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold tracking-[0.15em]">
          YOUR WORD
        </span>
        <LetterTiles letters={[...(board.mySecret ?? "")]} size="sm" />
      </div>
      <GuessRows guesses={board.guesses[seat]} title="YOUR GUESSES" />
      <GuessRows
        guesses={board.guesses[other]}
        size="sm"
        title={`${names[other].toUpperCase()}'S GUESSES`}
      />
      <MarkLegend />
      {board.phase === "guessing" && myTurn ? (
        <Card className="flex flex-col gap-3 p-3" tone="sky">
          <form className="flex gap-2" onSubmit={submit}>
            <input
              aria-label={`Your guess, ${length} letters`}
              autoCapitalize="none"
              autoComplete="off"
              className="border-ink font-display h-12 min-w-0 flex-1 rounded-full border-3 bg-white px-5 text-xl tracking-[0.3em] uppercase outline-none"
              onChange={onChange}
              value={entry}
            />
            <Button
              disabled={entry.length !== length || pending}
              raised
              tone="coral"
              type="submit"
            >
              Guess
            </Button>
          </form>
          <LetterKeyboard isDisabled={never} onPress={type} toneOf={toneOf} />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">
              {left} guess{left === 1 ? "" : "es"} left
            </span>
            <Button
              disabled={entry.length === 0}
              onClick={erase}
              size="sm"
              tone="paper"
            >
              Delete
            </Button>
          </div>
          <ErrorLine error={error} />
        </Card>
      ) : null}
      {board.phase === "guessing" && !myTurn ? (
        <WaitingCard>{names[other]}'s turn…</WaitingCard>
      ) : null}
    </div>
  );
}
