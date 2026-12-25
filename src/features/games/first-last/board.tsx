"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import {
  ErrorLine,
  SectionLabel,
  useSend,
  useTurnTimer,
  WaitingCard,
} from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { FirstLastView } from "./engine";

const NON_LETTERS = /[^a-zA-Z]/gu;

/** First & Last: start with their word's last letter. */
export function FirstLastBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as FirstLastView | null;
  const { send, error, pending } = useSend(onMove);
  const [word, setWord] = useState("");
  const myTurn = board?.turnOf === seat;

  const expire = useCallback(() => {
    send({ type: "pass" });
  }, [send]);
  const left = useTurnTimer(
    board?.config.turnSeconds ?? 0,
    String(board?.chain.length ?? 0),
    Boolean(myTurn),
    expire
  );
  const onChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setWord(event.target.value.replace(NON_LETTERS, "").slice(0, 20));
  }, []);
  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      if (await send({ type: "word", word })) {
        setWord("");
      }
    },
    [send, word]
  );
  const challenge = useCallback(() => send({ type: "challenge" }), [send]);
  const pass = useCallback(() => send({ type: "pass" }), [send]);

  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const last = board.chain.at(-1);
  const canChallenge = last?.by !== null && last?.by !== undefined;

  return (
    <div className="flex flex-col gap-4">
      <SectionLabel>
        THE CHAIN · {board.chain.length}{" "}
        {board.chain.length === 1 ? "WORD" : "WORDS"}
      </SectionLabel>
      <ol className="flex flex-wrap items-center gap-1.5">
        {board.chain.map((link, index) => (
          <li className="flex items-center gap-1.5" key={link.word}>
            {index > 0 ? <span aria-hidden="true">→</span> : null}
            <span
              className={cn(
                "border-ink font-heading rounded-full border-3 px-3 py-1 font-extrabold",
                link.by === null && "bg-paper",
                link.by === 0 && "bg-sky",
                link.by === 1 && "bg-bubblegum"
              )}
            >
              {link.word.slice(0, -1)}
              <span className="underline decoration-2">
                {link.word.slice(-1)}
              </span>
            </span>
          </li>
        ))}
      </ol>

      {myTurn ? (
        <Card className="flex flex-col gap-3 p-4" tone="sky">
          <div className="flex items-center justify-between">
            <span className="font-heading text-lg font-extrabold">
              Starts with{" "}
              <span className="font-display bg-sun border-ink rounded-lg border-2 px-2 uppercase">
                {board.needs}
              </span>
            </span>
            {board.config.turnSeconds > 0 ? (
              <span
                aria-live="polite"
                className={cn(
                  "font-display text-2xl",
                  left <= 5 && "text-coral-text"
                )}
              >
                {left}s
              </span>
            ) : null}
          </div>
          <form className="flex gap-2" onSubmit={submit}>
            <input
              aria-label={`Next word, starting with ${board.needs.toUpperCase()}`}
              autoCapitalize="none"
              autoComplete="off"
              className="border-ink font-heading h-12 min-w-0 flex-1 rounded-full border-3 bg-white px-5 font-bold outline-none"
              onChange={onChange}
              placeholder={`${board.needs}…`}
              value={word}
            />
            <Button
              disabled={word.length < 3 || pending}
              raised
              tone="coral"
              type="submit"
            >
              Play
            </Button>
          </form>
          <ErrorLine error={error} />
          <div className="flex items-center justify-between gap-2">
            {canChallenge ? (
              <Button
                disabled={pending}
                onClick={challenge}
                size="sm"
                tone="paper"
              >
                “{last?.word}” isn't a word!
              </Button>
            ) : (
              <span />
            )}
            <button
              className="py-3 text-sm font-bold underline"
              onClick={pass}
              type="button"
            >
              I'm stuck (lose the round)
            </button>
          </div>
        </Card>
      ) : null}
      {myTurn || board.done ? null : (
        <WaitingCard>{names[other]}'s turn…</WaitingCard>
      )}
    </div>
  );
}
