"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Stroke } from "../draw-kit";
import { ErrorLine, useSend, WaitingCard } from "../ui/board-kit";
import { DrawingCanvas, DrawingTools, usePen } from "../ui/drawing-canvas";
import type { BoardProps } from "../ui/play/types";
import type { DoodleView } from "./engine";

/** Doodle Guess: one draws the secret word, the other guesses. */
export function DoodleGuessBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as DoodleView | null;
  const { send, error, pending } = useSend(onMove);
  const pen = usePen();
  const [guess, setGuess] = useState("");

  const stroke = useCallback(
    (next: Stroke) => {
      onMove({ type: "stroke", stroke: next });
    },
    [onMove]
  );
  const undo = useCallback(() => send({ type: "undo" }), [send]);
  const ready = useCallback(() => send({ type: "ready" }), [send]);
  const giveUp = useCallback(() => send({ type: "giveUp" }), [send]);
  const onChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setGuess(event.target.value.slice(0, 30));
  }, []);
  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      if (await send({ type: "guess", text: guess })) {
        setGuess("");
      }
    },
    [guess, send]
  );

  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const drawing = board.drawer === seat;
  const myTurn = board.turnOf === seat;
  const triesLeft = board.config.tries - board.guesses.length;

  return (
    <div className="flex flex-col gap-3">
      {drawing && board.word ? (
        <Card className="p-3 text-center" tone="sun">
          <span className="text-xs font-extrabold tracking-[0.15em]">
            DRAW THIS
          </span>
          <p className="font-display text-3xl uppercase">{board.word}</p>
        </Card>
      ) : (
        <p className="font-heading text-center font-extrabold">
          {names[board.drawer]} is drawing. What is it?
        </p>
      )}

      <DrawingCanvas
        color={pen.color}
        editable={drawing && myTurn}
        label={`Drawing by ${names[board.drawer]}, ${board.strokes.length} strokes`}
        onStroke={stroke}
        strokes={board.strokes}
        width={pen.width}
      />

      {board.guesses.length > 0 ? (
        <p className="text-sm font-bold">
          Guesses so far: {board.guesses.join(", ")}
        </p>
      ) : null}

      {drawing && myTurn ? (
        <>
          <DrawingTools
            canUndo={board.undoable > 0}
            color={pen.color}
            onColor={pen.setColor}
            onUndo={undo}
            onWidth={pen.setWidth}
            width={pen.width}
          />
          <Button
            block
            disabled={board.strokes.length === 0 || pending}
            onClick={ready}
            raised
            tone="coral"
          >
            {board.guesses.length > 0
              ? "Added more, guess again"
              : "Ready, guess!"}
          </Button>
        </>
      ) : null}

      {!drawing && myTurn ? (
        <Card className="flex flex-col gap-2 p-3" tone="sky">
          <form className="flex gap-2" onSubmit={submit}>
            <input
              aria-label="Your guess"
              autoCapitalize="none"
              autoComplete="off"
              className="border-ink font-heading h-12 min-w-0 flex-1 rounded-full border-3 bg-white px-5 font-bold outline-none"
              onChange={onChange}
              placeholder="It's a…"
              value={guess}
            />
            <Button
              disabled={guess.trim().length === 0 || pending}
              raised
              tone="coral"
              type="submit"
            >
              Guess
            </Button>
          </form>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">
              {triesLeft} {triesLeft === 1 ? "try" : "tries"} left
            </span>
            <button
              className="py-3 text-sm font-bold underline"
              onClick={giveUp}
              type="button"
            >
              Give up
            </button>
          </div>
        </Card>
      ) : null}

      {!myTurn && board.turnOf !== null ? (
        <WaitingCard>
          {board.phase === "draw"
            ? `${names[other]} is drawing…`
            : `${names[other]} is guessing…`}
        </WaitingCard>
      ) : null}
      <ErrorLine error={error} />
    </div>
  );
}
