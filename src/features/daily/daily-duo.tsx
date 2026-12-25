"use client";

import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import type { Route } from "next";
import Link from "next/link";
import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { playSound } from "@/lib/feedback/sound";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

const MAX = 280;

function AnswerForm({ duoId }: { duoId: Id<"duos"> }) {
  const answer = useMutation(api.daily.answer);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const onChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) =>
      setText(event.target.value.slice(0, MAX)),
    []
  );
  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      setPending(true);
      setError(null);
      try {
        await answer({ duoId, text });
        playSound("correct");
      } catch (caught) {
        const message =
          caught instanceof ConvexError
            ? (caught.data as { message?: string }).message
            : null;
        setError(message ?? "Couldn't save. Try again.");
      } finally {
        setPending(false);
      }
    },
    [answer, duoId, text]
  );
  return (
    <form className="flex flex-col gap-2" onSubmit={submit}>
      <textarea
        aria-label="Your answer"
        className="border-ink min-h-28 rounded-[18px] border-3 bg-white p-3 font-semibold outline-none"
        onChange={onChange}
        placeholder="Type your answer…"
        value={text}
      />
      <div className="flex items-center justify-between">
        <span className="text-ink-muted text-xs font-bold">
          {text.length}/{MAX}
        </span>
        <Button
          disabled={pending || text.trim().length === 0}
          raised
          tone="coral"
          type="submit"
        >
          Send
        </Button>
      </div>
      {error ? (
        <p className="text-coral-text text-sm font-extrabold" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}

function Journal({ duoId, partner }: { duoId: Id<"duos">; partner: string }) {
  const entries = useQuery(api.daily.journal, { duoId }) ?? [];
  if (entries.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="journal-heading" className="flex flex-col gap-2">
      <h2
        className="text-xs font-extrabold tracking-[0.15em]"
        id="journal-heading"
      >
        JOURNAL
      </h2>
      {entries.map((entry) => (
        <Card
          className="flex flex-col gap-1 p-3"
          key={entry.day}
          shadow="sm"
          tone="white"
        >
          <span className="text-ink-muted text-xs font-extrabold">
            {entry.day}
          </span>
          <p className="font-bold">{entry.prompt}</p>
          <p className="text-sm">
            <b>You:</b> {entry.mine}
          </p>
          <p className="text-sm">
            <b>@{partner}:</b> {entry.theirs}
          </p>
        </Card>
      ))}
    </section>
  );
}

function Live({ duoId }: { duoId: Id<"duos"> }) {
  const today = useQuery(api.daily.today, { duoId });
  if (today === undefined) {
    return <p className="font-bold">Loading…</p>;
  }
  const partner = today.partner?.displayName ?? "them";
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-4" shadow="lg" tone="sun">
        <span className="text-xs font-extrabold tracking-[0.15em]">
          TODAY WITH @{partner.toUpperCase()}
        </span>
        <h1 className="font-display text-[26px] leading-tight">
          {today.prompt}
        </h1>
        {today.myAnswer === null ? <AnswerForm duoId={duoId} /> : null}
        {today.myAnswer === null ? (
          <p className="text-sm font-bold">
            {today.partnerAnswered
              ? `@${partner} answered! Reply to see it.`
              : "Answer first, theirs unlocks when you both reply."}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <p>
              <b>You:</b> {today.myAnswer}
            </p>
            <p>
              <b>@{partner}:</b>{" "}
              {today.partnerAnswer ??
                (today.partnerAnswered ? "…" : "hasn't answered yet")}
            </p>
          </div>
        )}
      </Card>
      <Journal duoId={duoId} partner={partner} />
    </div>
  );
}

/** Today's question with one duo partner, plus the journal. */
export function DailyDuo({ duoId }: { duoId: string }) {
  return (
    <div className="flex flex-col gap-4">
      <Link className="font-heading font-bold" href={"/daily" as Route}>
        ← Daily question
      </Link>
      {hasBackend ? (
        <Live duoId={duoId as Id<"duos">} />
      ) : (
        <p className="font-bold">Needs the backend.</p>
      )}
    </div>
  );
}
