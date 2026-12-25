"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { vibrate } from "@/lib/feedback/haptics";
import { playSound } from "@/lib/feedback/sound";
import type { BoardProps } from "../ui/play/types";
import type { CodeBreakerView, Guess, Mark } from "./engine";

const MARK_STYLE: Record<Mark, string> = {
  hit: "bg-mint",
  near: "bg-sun",
  miss: "bg-white",
};
const MARK_LABEL: Record<Mark, string> = {
  hit: "right spot",
  near: "wrong spot",
  miss: "not in code",
};
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"] as const;

function Digits({
  code,
  length,
  marks,
}: {
  code: string;
  length: number;
  marks?: Mark[];
}) {
  return (
    <span className="flex gap-1.5">
      {Array.from({ length }, (_, index) => {
        const mark = marks?.[index];
        return (
          <span
            className={cn(
              "border-ink font-display flex size-11 items-center justify-center rounded-xl border-3 text-xl",
              mark ? MARK_STYLE[mark] : "bg-white"
            )}
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length slots
            key={index}
          >
            {code.charAt(index) || "·"}
            {mark ? (
              <span className="sr-only">, {MARK_LABEL[mark]}</span>
            ) : null}
          </span>
        );
      })}
    </span>
  );
}

function GuessList({
  guesses,
  length,
  title,
}: {
  guesses: Guess[];
  length: number;
  title: string;
}) {
  if (guesses.length === 0) {
    return null;
  }
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-xs font-extrabold tracking-[0.15em]">{title}</h2>
      <ol className="flex flex-col gap-2">
        {guesses.map((guess, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: guesses are append-only
          <li className="flex items-center gap-3" key={index}>
            <span className="text-ink-muted w-5 text-right text-sm font-extrabold">
              {index + 1}
            </span>
            <Digits code={guess.code} length={length} marks={guess.marks} />
          </li>
        ))}
      </ol>
    </section>
  );
}

function KeyButton({
  digit,
  disabled,
  onPress,
}: {
  digit: string;
  disabled: boolean;
  onPress: (digit: string) => void;
}) {
  const onClick = useCallback(() => onPress(digit), [digit, onPress]);
  return (
    <button
      className="border-ink font-display h-12 rounded-xl border-3 bg-white text-xl active:translate-y-[2px] disabled:opacity-30"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {digit}
    </button>
  );
}

function Keypad({
  length,
  allowRepeats,
  submitLabel,
  onSubmit,
}: {
  length: number;
  allowRepeats: boolean;
  submitLabel: string;
  onSubmit: (code: string) => Promise<string | null>;
}) {
  const [entry, setEntry] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const press = useCallback(
    (digit: string) => {
      vibrate("tap");
      setError(null);
      setEntry((current) =>
        current.length < length ? current + digit : current
      );
    },
    [length]
  );
  const erase = useCallback(
    () => setEntry((current) => current.slice(0, -1)),
    []
  );
  const submit = useCallback(async () => {
    setPending(true);
    const problem = await onSubmit(entry);
    setPending(false);
    if (problem) {
      setError(problem);
      vibrate("error");
    } else {
      setEntry("");
      playSound("flip");
    }
  }, [entry, onSubmit]);

  return (
    <div className="flex flex-col items-center gap-3">
      <Digits code={entry} length={length} />
      {error ? (
        <p className="text-coral-text text-sm font-extrabold" role="alert">
          {error}
        </p>
      ) : null}
      <div className="grid w-full grid-cols-5 gap-2">
        {KEYS.map((digit) => (
          <KeyButton
            digit={digit}
            disabled={
              entry.length >= length || (!allowRepeats && entry.includes(digit))
            }
            key={digit}
            onPress={press}
          />
        ))}
      </div>
      <div className="flex w-full gap-2">
        <Button
          className="flex-1"
          disabled={entry.length === 0}
          onClick={erase}
          tone="paper"
        >
          Delete
        </Button>
        <Button
          className="flex-[2]"
          disabled={entry.length !== length || pending}
          onClick={submit}
          raised
          tone="coral"
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}

/** Code Breaker: pick a secret, then take turns cracking the other's. */
export function CodeBreakerBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as CodeBreakerView | null;
  const setSecret = useCallback(
    (code: string) => onMove({ type: "secret", code }),
    [onMove]
  );
  const guess = useCallback(
    (code: string) => onMove({ type: "guess", code }),
    [onMove]
  );
  if (!board) {
    return null;
  }
  const { digits, allowRepeats } = board.config;
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const myTurn = board.turn === seat;

  if (board.phase === "secrets") {
    if (board.secretsSet[seat]) {
      return (
        <Card
          className="flex flex-col items-center gap-3 p-5 text-center"
          tone="white"
        >
          <span className="text-xs font-extrabold tracking-[0.15em]">
            YOUR SECRET
          </span>
          <Digits code={board.mySecret ?? ""} length={digits} />
          <p className="font-bold">
            Waiting for {names[other]} to pick theirs…
          </p>
        </Card>
      );
    }
    return (
      <Card className="flex flex-col gap-3 p-4" tone="grape">
        <div className="text-center">
          <h2 className="font-heading text-xl font-extrabold">
            Set your secret code
          </h2>
          <p className="text-sm font-semibold">
            {names[other]} can't see it.{" "}
            {allowRepeats ? "Repeats allowed." : "All digits different."}
          </p>
        </div>
        <Keypad
          allowRepeats={allowRepeats}
          length={digits}
          onSubmit={setSecret}
          submitLabel="Lock it in"
        />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold tracking-[0.15em]">
          YOUR CODE
        </span>
        <Digits code={board.mySecret ?? ""} length={digits} />
      </div>
      <GuessList
        guesses={board.guesses[seat]}
        length={digits}
        title="YOUR GUESSES"
      />
      <GuessList
        guesses={board.guesses[other]}
        length={digits}
        title={`${names[other].toUpperCase()}'S GUESSES`}
      />
      <p className="text-ink-soft text-xs font-bold">
        <span className="bg-mint border-ink mr-1 inline-block size-3 rounded border-2" />{" "}
        right spot
        <span className="bg-sun border-ink mr-1 ml-3 inline-block size-3 rounded border-2" />{" "}
        wrong spot
      </p>
      {board.phase === "guessing" && myTurn ? (
        <Card className="p-4" tone="sky">
          <Keypad
            allowRepeats={allowRepeats}
            length={digits}
            onSubmit={guess}
            submitLabel="Guess"
          />
        </Card>
      ) : null}
      {board.phase === "guessing" && !myTurn ? (
        <Card
          className="font-heading p-4 text-center font-extrabold"
          tone="paper"
        >
          {names[other]}'s turn…
        </Card>
      ) : null}
    </div>
  );
}
