"use client";

import { useQuery } from "convex/react";
import { useCallback, useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Markdown } from "@/components/ui/markdown";
import { api } from "../../../convex/_generated/api";

const KEY = "oddpair:dismissed-announcements";

function readDismissed(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

/** The top live announcement on Home; pinned ones can't be dismissed. */
export function AnnouncementCard() {
  const items = useQuery(api.announcements.current) ?? [];
  const [dismissed, setDismissed] = useState<string[]>([]);
  useEffect(() => setDismissed(readDismissed()), []);
  const top = items.find((item) => item.pinned || !dismissed.includes(item.id));
  const dismiss = useCallback(() => {
    if (!top) {
      return;
    }
    const next = [...dismissed, top.id];
    setDismissed(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next.slice(-50)));
    } catch {
      // Private mode: it just comes back next visit.
    }
  }, [dismissed, top]);
  if (!top) {
    return null;
  }
  return (
    <Card className="flex flex-col gap-2 p-4" tone="mint">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-heading text-lg leading-tight font-extrabold">
          📣 {top.title}
        </h2>
        {top.pinned ? null : (
          <button
            aria-label="Dismiss announcement"
            className="font-heading text-xl"
            onClick={dismiss}
            type="button"
          >
            ×
          </button>
        )}
      </div>
      {top.imageUrl ? (
        // biome-ignore lint/performance/noImgElement: Convex storage URLs aren't known to next/image at build time
        <img
          alt=""
          className="border-ink h-auto w-full rounded-xl border-3"
          height={240}
          src={top.imageUrl}
          width={480}
        />
      ) : null}
      <Markdown text={top.body} />
    </Card>
  );
}
