"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { LoveLanguage } from "../content/love-languages";
import {
  LOVE_LANGUAGE_INFO,
  LOVE_LANGUAGE_QUESTIONS,
  LOVE_LANGUAGES,
} from "../content/love-languages";
import {
  ErrorLine,
  OptionButton,
  SectionLabel,
  useSend,
  WaitingCard,
} from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { LoveLanguageView, Profile } from "./engine";

export function ProfileBars({ profile }: { profile: Profile }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {LOVE_LANGUAGES.map((language) => (
        <li
          className="flex items-center gap-2 text-sm font-bold"
          key={language}
        >
          <span className="w-28 shrink-0">
            {LOVE_LANGUAGE_INFO[language].name}
          </span>
          <span className="border-ink bg-paper h-3 flex-1 overflow-hidden rounded-full border-2">
            <span
              className="bg-coral block h-full"
              style={{ width: `${(profile[language] / 4) * 100}%` }}
            />
          </span>
          <span className="w-4 text-right">{profile[language]}</span>
        </li>
      ))}
    </ul>
  );
}

function Questions({
  pending,
  error,
  onDone,
}: {
  pending: boolean;
  error: string | null;
  onDone: (picks: number[]) => void;
}) {
  const [picks, setPicks] = useState<number[]>([]);
  const index = picks.length;
  const question = LOVE_LANGUAGE_QUESTIONS[index];
  const pick = useCallback((option: number) => {
    setPicks((current) => [...current, option]);
  }, []);
  const back = useCallback(
    () => setPicks((current) => current.slice(0, -1)),
    []
  );
  const send = useCallback(() => onDone(picks), [onDone, picks]);

  if (!question) {
    return (
      <Card className="flex flex-col gap-3 p-4 text-center" tone="mint">
        <p className="font-heading text-lg font-extrabold">All ten answered!</p>
        <div className="flex gap-2">
          <Button className="flex-1" onClick={back} tone="paper">
            Back
          </Button>
          <Button
            className="flex-[2]"
            disabled={pending}
            onClick={send}
            raised
            tone="coral"
          >
            Send my answers
          </Button>
        </div>
        <ErrorLine error={error} />
      </Card>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-sm font-extrabold">
        {index + 1} of {LOVE_LANGUAGE_QUESTIONS.length} · Which means more to
        you?
      </p>
      {question.options.map((option, optionIndex) => (
        <OptionButton
          index={optionIndex}
          key={option.text}
          label={option.text}
          onPick={pick}
        />
      ))}
      {index > 0 ? (
        <button
          className="py-3 text-sm font-bold underline"
          onClick={back}
          type="button"
        >
          Back
        </button>
      ) : null}
    </div>
  );
}

/** Love Language Quiz: answer privately, guess theirs, compare. */
export function LoveLanguageBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as LoveLanguageView | null;
  const { send, error, pending } = useSend(onMove);
  const submitAnswers = useCallback(
    (picks: number[]) => send({ type: "answers", picks }),
    [send]
  );
  const guess = useCallback(
    (index: number) =>
      send({ type: "guess", language: LOVE_LANGUAGES[index] as LoveLanguage }),
    [send]
  );
  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;

  if (board.phase === "answer") {
    return board.done[seat] ? (
      <WaitingCard>Waiting for {names[other]} to answer…</WaitingCard>
    ) : (
      <Questions error={error} onDone={submitAnswers} pending={pending} />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {board.myProfile ? (
        <Card className="flex flex-col gap-2 p-4" tone="white">
          <SectionLabel>YOUR RESULTS</SectionLabel>
          <ProfileBars profile={board.myProfile} />
        </Card>
      ) : null}
      {board.phase === "guess" && !board.done[seat] ? (
        <div className="flex flex-col gap-3">
          <p className="font-heading text-center text-lg font-extrabold">
            What's {names[other]}'s top love language?
          </p>
          {LOVE_LANGUAGES.map((language, index) => (
            <OptionButton
              disabled={pending}
              index={index}
              key={language}
              label={LOVE_LANGUAGE_INFO[language].name}
              onPick={guess}
            />
          ))}
          <ErrorLine error={error} />
        </div>
      ) : null}
      {board.phase === "guess" && board.done[seat] ? (
        <WaitingCard>Waiting for {names[other]}'s guess…</WaitingCard>
      ) : null}
    </div>
  );
}
