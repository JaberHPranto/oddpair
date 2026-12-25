"use client";

import { useQuery } from "convex/react";
import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sticker } from "@/components/ui/sticker";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { ErrorLine, OptionButton, useSend, WaitingCard } from "../ui/board-kit";
import type { BoardProps } from "../ui/play/types";
import type { StorySparkView } from "./engine";

/** The scene the AI is writing right now, word by word. */
function LiveScene({ sessionId }: { sessionId: string }) {
  const stream = useQuery(api.ai.stream, {
    sessionId: sessionId as Id<"sessions">,
  });
  const text = stream?.text ?? "";
  return (
    <Card className="flex flex-col gap-2 p-4" tone="paper">
      <span className="flex items-center gap-2 text-xs font-extrabold tracking-[0.15em]">
        <Sticker decorative name="duo-thinking" size={32} /> THE STORYTELLER IS
        WRITING…
      </span>
      <p aria-live="polite" className="leading-relaxed">
        {text}
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block w-2 animate-pulse"
        >
          ▍
        </span>
      </p>
    </Card>
  );
}

function WriteOwn({
  onSubmit,
  pending,
}: {
  onSubmit: (text: string) => Promise<boolean>;
  pending: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const show = useCallback(() => setOpen(true), []);
  const onChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setText(event.target.value.slice(0, 120)),
    []
  );
  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      if (await onSubmit(text)) {
        setText("");
        setOpen(false);
      }
    },
    [onSubmit, text]
  );
  if (!open) {
    return (
      <button
        className="text-sm font-bold underline"
        onClick={show}
        type="button"
      >
        Write your own twist
      </button>
    );
  }
  return (
    <form className="flex gap-2" onSubmit={submit}>
      <input
        aria-label="Your twist"
        className="border-ink h-12 min-w-0 flex-1 rounded-full border-3 bg-white px-4 font-semibold outline-none"
        onChange={onChange}
        placeholder="They hear a knock at the door…"
        value={text}
      />
      <Button
        disabled={text.trim().length < 2 || pending}
        raised
        tone="coral"
        type="submit"
      >
        Go
      </Button>
    </form>
  );
}

function PartRow({
  part,
  names,
}: {
  part: StorySparkView["parts"][number];
  names: [string, string];
}) {
  if (part.kind === "story") {
    return (
      <Card className="p-4 leading-relaxed" shadow="sm" tone="white">
        {part.text}
      </Card>
    );
  }
  return (
    <p className="font-heading bg-sky self-end rounded-full px-4 py-1.5 font-extrabold">
      {names[part.seat].replace(" (you)", "")}: {part.text}
    </p>
  );
}

/** Story Spark: read the scene, pick what happens next. */
export function StorySparkBoard({ view, seat, names, onMove }: BoardProps) {
  const board = view.board as StorySparkView | null;
  const { send, error, pending } = useSend(onMove);
  const end = useRef<HTMLDivElement>(null);
  const choose = useCallback(
    (index: number) => send({ type: "choose", index }),
    [send]
  );
  const write = useCallback(
    (text: string) => send({ type: "write", text }),
    [send]
  );
  const retry = useCallback(() => send({ type: "retry" }), [send]);
  const count = board?.parts.length ?? 0;

  useEffect(() => {
    if (count > 0) {
      end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [count]);

  if (!board) {
    return null;
  }
  const other: 0 | 1 = seat === 0 ? 1 : 0;
  const myTurn = board.turnOf === seat;
  const together = view.mode === "together";

  return (
    <div className="flex flex-col gap-3">
      <p className="text-ink-soft text-sm font-bold">
        Pick {Math.min(board.picks + 1, board.config.turns)} of{" "}
        {board.config.turns}
      </p>
      {board.parts.map((part, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: story parts are append-only
        <PartRow key={index} names={names} part={part} />
      ))}

      {board.phase === "waiting-ai" ? <LiveScene sessionId={view.id} /> : null}

      {board.phase === "error" ? (
        <Card className="flex flex-col gap-2 p-4 text-center" tone="sun">
          <p className="font-bold">
            The storyteller lost the thread. No credits were used for that.
          </p>
          <Button disabled={pending} onClick={retry} raised tone="coral">
            Try again
          </Button>
        </Card>
      ) : null}

      {board.phase === "choosing" && (myTurn || together) ? (
        <Card className="flex flex-col gap-2 p-4" tone="grape">
          <h2 className="font-heading text-lg font-extrabold">
            {together
              ? `${names[board.turn]}, what happens next?`
              : "What happens next?"}
          </h2>
          {board.choices.map((choice, index) => (
            <OptionButton
              disabled={pending}
              index={index}
              key={choice}
              label={choice}
              onPick={choose}
            />
          ))}
          <WriteOwn onSubmit={write} pending={pending} />
          <ErrorLine error={error} />
        </Card>
      ) : null}
      {board.phase === "choosing" && !myTurn && !together ? (
        <WaitingCard>{names[other]} is picking…</WaitingCard>
      ) : null}
      {board.endNote ? <WaitingCard>{board.endNote}</WaitingCard> : null}
      <div ref={end} />
    </div>
  );
}
