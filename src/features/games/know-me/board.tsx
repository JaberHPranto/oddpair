"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorLine, OptionButton, useSend, WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { KnowMeView } from "./engine";

/** How Well Do You Know Me: answer about yourself, then guess them. */
export function KnowMeBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as KnowMeView | null;
  const { send, error, pending } = useSend(onMove);
  const [picks, setPicks] = useState<number[]>([]);
  const phase = board?.phase;
  const [step, setStep] = useState(0);
  const [lastPhase, setLastPhase] = useState(phase);
  if (phase !== lastPhase) {
    setLastPhase(phase);
    setPicks([]);
    setStep(0);
  }

  const choose = useCallback(
    (option: number) => {
      setPicks((current) => {
        const next = [...current];
        next[step] = option;
        return next;
      });
      setStep((current) => current + 1);
    },
    [step]
  );
  const back = useCallback(
    () => setStep((current) => Math.max(0, current - 1)),
    []
  );
  const submit = useCallback(
    () => send({ type: phase === "answer" ? "answers" : "guesses", picks }),
    [phase, picks, send]
  );

  if (!board || board.phase === "done") {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const total = board.questions.length;
  if (board.submitted[seat]) {
    return (
      <WaitingCard>
        {board.phase === "answer" ? "Answers in!" : "Guesses in!"} Waiting for{" "}
        {names[other]}…
      </WaitingCard>
    );
  }
  const guessing = board.phase === "guess";
  const question = board.questions[step];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-ink-soft text-sm font-bold">
        {guessing ? `Guess what ${names[other]} said` : "Answer about yourself"}{" "}
        · {Math.min(step + 1, total)} of {total}
      </p>
      {question ? (
        <Card
          className="flex flex-col gap-3 p-4"
          tone={guessing ? "sky" : "grape"}
        >
          <h2 className="font-heading text-center text-xl font-extrabold">
            {question.q}
          </h2>
          <div className="flex flex-col gap-2">
            {question.options.map((option, index) => (
              <OptionButton
                index={index}
                key={option}
                label={option}
                onPick={choose}
                selected={picks[step] === index}
              />
            ))}
          </div>
        </Card>
      ) : (
        <Card className="flex flex-col gap-3 p-4 text-center" tone="sun">
          <h2 className="font-heading text-xl font-extrabold">All done?</h2>
          <Button
            block
            disabled={pending}
            onClick={submit}
            raised
            size="lg"
            tone="coral"
          >
            {guessing ? "Lock in my guesses" : "Lock in my answers"}
          </Button>
        </Card>
      )}
      <ErrorLine error={error} />
      {step > 0 ? (
        <button
          className="text-sm font-bold underline"
          onClick={back}
          type="button"
        >
          Back
        </button>
      ) : null}
    </div>
  );
}
