"use client";

import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Stroke } from "../draw-kit";
import { ErrorLine, useSend } from "../ui/board-kit";
import { DrawingCanvas, DrawingTools, usePen } from "../ui/drawing-canvas";
import type { BoardProps } from "../ui/play/types";
import type { DrawTogetherView } from "./engine";

/** Draw Together: one prompt, one canvas, both pens. */
export function DrawTogetherBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as DrawTogetherView | null;
  const { send, error, pending } = useSend(onMove);
  const pen = usePen();
  const stroke = useCallback(
    (next: Stroke) => {
      onMove({ type: "stroke", stroke: next });
    },
    [onMove]
  );
  const undo = useCallback(() => send({ type: "undo" }), [send]);
  const finish = useCallback(() => send({ type: "finish" }), [send]);

  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const mine = board.strokes.some((s) => s.by === seat);
  return (
    <div className="flex flex-col gap-3">
      <Card className="p-3 text-center" tone="sun">
        <span className="text-xs font-extrabold tracking-[0.15em]">
          DRAW TOGETHER
        </span>
        <p className="font-heading text-xl font-extrabold">{board.prompt}</p>
      </Card>
      <DrawingCanvas
        color={pen.color}
        editable={!board.done}
        label={`Shared drawing, ${board.strokes.length} strokes`}
        onStroke={stroke}
        strokes={board.strokes}
        width={pen.width}
      />
      {board.done ? null : (
        <>
          <DrawingTools
            canUndo={mine}
            color={pen.color}
            onColor={pen.setColor}
            onUndo={undo}
            onWidth={pen.setWidth}
            width={pen.width}
          />
          {board.finished[seat] ? (
            <p className="font-heading text-center font-extrabold">
              You're done. Waiting for {names[other]}… (drawing more un-finishes
              you)
            </p>
          ) : (
            <Button
              block
              disabled={pending}
              onClick={finish}
              raised
              tone="mint"
            >
              I'm finished
            </Button>
          )}
          {board.finished[other] && !board.finished[seat] ? (
            <p className="text-center text-sm font-bold">
              {names[other]} is finished.
            </p>
          ) : null}
        </>
      )}
      <ErrorLine error={error} />
    </div>
  );
}
