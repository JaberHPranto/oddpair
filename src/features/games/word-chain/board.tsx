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
import type { WordChainView } from "./engine";

/** Word Chain: join words into compounds, judge the doubtful ones. */
export function WordChainBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as WordChainView | null;
  const { send, error, pending } = useSend(onMove);
  const [word, setWord] = useState("");
  const myTurn = board?.turnOf === seat;
  const judging = Boolean(board?.pending) && myTurn;
  const turnKey = `${board?.chain.length}-${board?.pending?.word ?? ""}`;

  const expire = useCallback(() => {
    send({ type: "pass" });
  }, [send]);
  const left = useTurnTimer(
    board?.config.turnSeconds ?? 0,
    turnKey,
    Boolean(myTurn && !judging),
    expire
  );

  const onChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setWord(event.target.value.replace(/[^a-zA-Z]/gu, "").slice(0, 20));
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
  const accept = useCallback(() => send({ type: "accept" }), [send]);
  const challenge = useCallback(() => send({ type: "challenge" }), [send]);
  const pass = useCallback(() => send({ type: "pass" }), [send]);

  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const last = board.chain.at(-1)?.word ?? "";

  return (
    <div className="flex flex-col gap-4">
      <SectionLabel>THE CHAIN</SectionLabel>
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
              title={link.checked ? undefined : "Accepted by the other player"}
            >
              {link.word}
              {link.checked ? "" : " *"}
            </span>
          </li>
        ))}
      </ol>

      {judging && board.pending ? (
        <Card className="flex flex-col gap-3 p-4" tone="sun">
          <p className="font-heading text-center text-lg font-extrabold">
            "{last} {board.pending.word}": is that a thing?
          </p>
          <div className="flex gap-2">
            <Button
              className="flex-1"
              disabled={pending}
              onClick={challenge}
              tone="paper"
            >
              Challenge
            </Button>
            <Button
              className="flex-1"
              disabled={pending}
              onClick={accept}
              raised
              tone="mint"
            >
              Accept
            </Button>
          </div>
        </Card>
      ) : null}

      {myTurn && !judging ? (
        <Card className="flex flex-col gap-3 p-4" tone="sky">
          <div className="flex items-center justify-between">
            <span className="font-heading text-lg font-extrabold">
              {last} + ?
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
              aria-label="Next word"
              autoCapitalize="none"
              autoComplete="off"
              className="border-ink font-heading h-12 min-w-0 flex-1 rounded-full border-3 bg-white px-5 font-bold outline-none"
              onChange={onChange}
              placeholder="door"
              value={word}
            />
            <Button
              disabled={word.length < 2 || pending}
              raised
              tone="coral"
              type="submit"
            >
              Play
            </Button>
          </form>
          <ErrorLine error={error} />
          <button
            className="text-sm font-bold underline"
            onClick={pass}
            type="button"
          >
            I'm stuck (lose the round)
          </button>
        </Card>
      ) : null}

      {myTurn ? null : (
        <WaitingCard>
          {board.pending
            ? `${names[other]} is judging your word…`
            : `${names[other]} is thinking…`}
        </WaitingCard>
      )}
      <p className="text-ink-muted text-xs font-semibold">
        * accepted by the other player
      </p>
    </div>
  );
}
