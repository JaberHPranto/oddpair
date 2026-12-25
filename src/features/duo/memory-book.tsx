"use client";

import { useQuery } from "convex/react";
import type { Route } from "next";
import Link from "next/link";
import { useCallback } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

function formatDay(value: number | string) {
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function download(name: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function Live({ duoId }: { duoId: Id<"duos"> }) {
  const stats = useQuery(api.stats.duo, { duoId });
  const partnerId = stats?.partner?.id as Id<"users"> | undefined;
  const highlights =
    useQuery(api.highlights.mine, partnerId ? { partnerId } : "skip") ?? [];
  const journal = useQuery(api.daily.journal, { duoId }) ?? [];
  const partner = stats?.partner?.displayName ?? "them";

  const print = useCallback(() => window.print(), []);
  const save = useCallback(() => {
    download(`oddpair-memories-${partner}.json`, {
      exportedAt: new Date().toISOString(),
      with: partner,
      highlights: highlights.map(({ title, lines, at, photoUrl }) => ({
        title,
        lines,
        date: new Date(at).toISOString(),
        photo: photoUrl,
      })),
      journal: journal.map(({ day, prompt, mine, theirs }) => ({
        day,
        prompt,
        you: mine,
        them: theirs,
      })),
    });
  }, [highlights, journal, partner]);

  if (stats === undefined) {
    return <p className="font-bold">Loading…</p>;
  }
  if (stats === null) {
    return <p className="font-bold">This duo isn't yours.</p>;
  }
  const empty = highlights.length === 0 && journal.length === 0;

  return (
    <article className="flex flex-col gap-4">
      <header className="flex flex-col items-center gap-2 text-center">
        {stats.partner?.avatarCharacter ? (
          <CharacterAvatar
            id={stats.partner.avatarCharacter}
            look={stats.partner.look}
            size={72}
          />
        ) : null}
        <h1 className="font-display text-3xl leading-none">You & @{partner}</h1>
        <p className="text-sm font-bold">
          {highlights.length} saved moments · {journal.length} daily answers
        </p>
      </header>

      <div className="flex gap-2 print:hidden">
        <Button
          className="flex-1"
          disabled={empty}
          onClick={print}
          raised
          tone="coral"
        >
          Print or save PDF
        </Button>
        <Button className="flex-1" disabled={empty} onClick={save} tone="paper">
          Download file
        </Button>
      </div>

      {empty ? (
        <Card className="p-4 text-center font-bold" tone="paper">
          Nothing here yet. Save a moment after a game, or answer the daily
          question together.
        </Card>
      ) : null}

      {highlights.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xs font-extrabold tracking-[0.15em]">
            SAVED MOMENTS
          </h2>
          {highlights.map((item) => (
            <Card
              className="flex break-inside-avoid flex-col gap-1 p-3"
              key={item.id}
              tone="white"
            >
              {item.photoUrl ? (
                // biome-ignore lint/performance/noImgElement: Convex storage URL, already resized on upload
                <img
                  alt={`Saved moment: ${item.title}`}
                  className="border-ink mb-1 w-full rounded-xl border-3 object-cover"
                  height={300}
                  src={item.photoUrl}
                  width={400}
                />
              ) : null}
              <span className="text-ink-muted text-xs font-bold">
                {formatDay(item.at)}
              </span>
              <span className="font-heading font-extrabold">
                ⭐ {item.title}
              </span>
              {item.lines.map((line) => (
                <span className="text-sm" key={line}>
                  {line}
                </span>
              ))}
            </Card>
          ))}
        </section>
      ) : null}

      {journal.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xs font-extrabold tracking-[0.15em]">
            DAILY JOURNAL
          </h2>
          {journal.map((entry) => (
            <Card
              className="flex break-inside-avoid flex-col gap-1.5 p-3"
              key={entry.day}
              tone="white"
            >
              <span className="text-ink-muted text-xs font-bold">
                {formatDay(entry.day)}
              </span>
              <span className="font-heading font-extrabold">
                💬 {entry.prompt}
              </span>
              <span className="text-sm">
                <b>You:</b> {entry.mine}
              </span>
              <span className="text-sm">
                <b>@{partner}:</b> {entry.theirs}
              </span>
            </Card>
          ))}
        </section>
      ) : null}
    </article>
  );
}

/** A printable, downloadable book of one duo's memories. */
export function MemoryBook({ duoId }: { duoId: string }) {
  return (
    <div className="flex flex-col gap-4">
      <Link
        className="font-heading -ml-1 self-start py-3 font-bold print:hidden"
        href={`/duo/${duoId}` as Route}
      >
        ← Duo
      </Link>
      {hasBackend ? (
        <Live duoId={duoId as Id<"duos">} />
      ) : (
        <p className="font-bold">Memories need the backend.</p>
      )}
    </div>
  );
}
