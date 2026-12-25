"use client";

import { useMutation, useQuery } from "convex/react";
import type { Route } from "next";
import Link from "next/link";
import { useCallback } from "react";
import { Card } from "@/components/ui/card";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

function RemoveButton({ id }: { id: Id<"highlights"> }) {
  const remove = useMutation(api.highlights.remove);
  const onClick = useCallback(
    () => remove({ highlightId: id }).catch(() => undefined),
    [id, remove]
  );
  return (
    <button
      className="text-ink-muted text-xs font-bold underline"
      onClick={onClick}
      type="button"
    >
      Remove
    </button>
  );
}

/** Saved moments, optionally only those with one partner. */
export function HighlightList({
  partnerId,
  title,
}: {
  partnerId?: Id<"users">;
  title: string;
}) {
  const items =
    useQuery(api.highlights.mine, partnerId ? { partnerId } : {}) ?? [];
  if (items.length === 0) {
    return null;
  }
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-xs font-extrabold tracking-[0.15em]">{title}</h2>
      {items.map((item) => (
        <Card
          className="flex flex-col gap-1 p-3"
          key={item.id}
          shadow="sm"
          tone="white"
        >
          <span className="font-heading font-extrabold">⭐ {item.title}</span>
          {item.lines.map((line) => (
            <span className="text-sm" key={line}>
              {line}
            </span>
          ))}
          <div className="flex items-center justify-between">
            <span className="text-ink-muted text-xs font-bold">
              {new Date(item.at).toLocaleDateString()}
            </span>
            <span className="flex gap-3">
              <Link
                className="text-xs font-bold underline"
                href={`/replay/${item.sessionId}` as Route}
              >
                Replay
              </Link>
              <RemoveButton id={item.id} />
            </span>
          </div>
        </Card>
      ))}
    </section>
  );
}
