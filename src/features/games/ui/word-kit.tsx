"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { Guess, Mark } from "../code-breaker/engine";
import { ErrorLine } from "./board-kit";

const NON_LETTERS = /[^a-zA-Z]/gu;
const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"] as const;

/** Keyboard colours: misses go dark so the letters still in play stand out. */
export const KEY_STYLE: Record<Mark, string> = {
  hit: "bg-mint",
  near: "bg-sun",
  miss: "bg-ink/25 text-ink-soft",
};

const MARK_STYLE: Record<Mark, string> = {
  hit: "bg-mint",
  near: "bg-sun",
  miss: "bg-paper",
};
const MARK_LABEL: Record<Mark, string> = {
  hit: "right spot",
  near: "wrong spot",
  miss: "not in the word",
};
const MARK_RANK: Record<Mark, number> = { miss: 0, near: 1, hit: 2 };

/** Best mark seen for each letter across guesses (for keyboard colours). */
export function letterMarks(guesses: Guess[]): Map<string, Mark> {
  const best = new Map<string, Mark>();
  for (const guess of guesses) {
    [...guess.code].forEach((letter, index) => {
      const mark = guess.marks[index] ?? "miss";
      const seen = best.get(letter);
      if (!seen || MARK_RANK[mark] > MARK_RANK[seen]) {
        best.set(letter, mark);
      }
    });
  }
  return best;
}

/** Form for hiding a word (Hangman Duo, Secret Word Duel). */
export function SecretWordForm({
  title,
  hint,
  min,
  max,
  pending,
  error,
  onSubmit,
}: {
  title: string;
  hint: string;
  min: number;
  max: number;
  pending: boolean;
  error: string | null;
  onSubmit: (word: string) => Promise<boolean>;
}) {
  const [word, setWord] = useState("");
  const onChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setWord(event.target.value.replace(NON_LETTERS, "").slice(0, max));
    },
    [max]
  );
  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      if (await onSubmit(word)) {
        setWord("");
      }
    },
    [onSubmit, word]
  );
  return (
    <Card className="flex flex-col gap-3 p-4" tone="grape">
      <div className="text-center">
        <h2 className="font-heading text-xl font-extrabold">{title}</h2>
        <p className="text-sm font-semibold">{hint}</p>
      </div>
      <form className="flex gap-2" onSubmit={submit}>
        <input
          aria-label="Your secret word"
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          className="border-ink font-heading h-12 min-w-0 flex-1 rounded-full border-3 bg-white px-5 font-bold tracking-wider uppercase outline-none"
          onChange={onChange}
          spellCheck={false}
          value={word}
        />
        <Button
          disabled={word.length < min || pending}
          raised
          tone="coral"
          type="submit"
        >
          Lock it in
        </Button>
      </form>
      <ErrorLine error={error} />
    </Card>
  );
}

function Key({
  letter,
  tone,
  disabled,
  onPress,
}: {
  letter: string;
  tone: string;
  disabled: boolean;
  onPress: (letter: string) => void;
}) {
  const onClick = useCallback(() => onPress(letter), [letter, onPress]);
  return (
    <button
      aria-label={letter.toUpperCase()}
      className={cn(
        "border-ink font-heading flex h-11 min-w-0 flex-1 items-center justify-center rounded-lg border-[2.5px] text-base font-extrabold uppercase",
        "active:translate-y-[2px] disabled:active:translate-y-0",
        tone
      )}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {letter}
    </button>
  );
}

/** On-screen QWERTY keyboard with per-letter colours. */
export function LetterKeyboard({
  toneOf,
  isDisabled,
  onPress,
}: {
  toneOf: (letter: string) => string;
  isDisabled: (letter: string) => boolean;
  onPress: (letter: string) => void;
}) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0">
      <legend className="sr-only">Letters</legend>
      {ROWS.map((row) => (
        <div className="flex gap-1" key={row}>
          {[...row].map((letter) => (
            <Key
              disabled={isDisabled(letter)}
              key={letter}
              letter={letter}
              onPress={onPress}
              tone={toneOf(letter)}
            />
          ))}
        </div>
      ))}
    </fieldset>
  );
}

/** One row of letter tiles, coloured by marks when given. */
export function LetterTiles({
  letters,
  marks,
  size = "md",
}: {
  letters: (string | null)[];
  marks?: Mark[];
  size?: "sm" | "md";
}) {
  return (
    <span className="flex gap-1">
      {letters.map((letter, index) => {
        const mark = marks?.[index];
        return (
          <span
            className={cn(
              "border-ink font-display flex items-center justify-center rounded-lg border-[2.5px] uppercase",
              size === "md" ? "size-10 text-lg" : "size-7 text-sm",
              mark ? MARK_STYLE[mark] : "bg-white"
            )}
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length slots
            key={index}
          >
            {letter ?? (
              <>
                <span aria-hidden="true">_</span>
                <span className="sr-only">blank</span>
              </>
            )}
            {mark ? (
              <span className="sr-only">, {MARK_LABEL[mark]}</span>
            ) : null}
          </span>
        );
      })}
    </span>
  );
}

/** A titled list of marked guesses. */
export function GuessRows({
  guesses,
  title,
  size,
}: {
  guesses: Guess[];
  title: string;
  size?: "sm" | "md";
}) {
  if (guesses.length === 0) {
    return null;
  }
  return (
    <section aria-label={title} className="flex flex-col gap-1.5">
      <h2 className="text-xs font-extrabold tracking-[0.15em]">{title}</h2>
      <ol className="flex flex-col gap-1.5">
        {guesses.map((guess, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: guesses are append-only
          <li key={index}>
            <LetterTiles
              letters={[...guess.code]}
              marks={guess.marks}
              size={size}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}

/** "right spot / wrong spot" legend. */
export function MarkLegend() {
  return (
    <p className="text-ink-soft text-xs font-bold">
      <span className="bg-mint border-ink mr-1 inline-block size-3 rounded border-2" />{" "}
      right spot
      <span className="bg-sun border-ink mr-1 ml-3 inline-block size-3 rounded border-2" />{" "}
      wrong spot
    </p>
  );
}
