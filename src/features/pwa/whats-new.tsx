"use client";

import { useQuery } from "convex/react";
import { useCallback, useEffect, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/ui/markdown";
import { Sheet } from "@/components/ui/sheet";
import { api } from "../../../convex/_generated/api";

const KEY = "oddpair:seen-announcements";
const FRESH_FOR = 14 * 24 * 60 * 60 * 1000;

function seenSince(): number | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? Number(raw) : null;
  } catch {
    return null;
  }
}

function markSeen(time: number) {
  try {
    localStorage.setItem(KEY, String(time));
  } catch {
    // Private mode: the sheet may show again next visit.
  }
}

function Live() {
  const items = useQuery(api.announcements.current) ?? [];
  const [shown, setShown] = useState<(typeof items)[number] | null>(null);

  useEffect(() => {
    if (shown || items.length === 0) {
      return;
    }
    const since = seenSince() ?? Date.now() - FRESH_FOR;
    const fresh = items
      .filter((item) => !item.pinned && item.startsAt > since)
      .sort((a, b) => b.startsAt - a.startsAt);
    if (fresh[0]) {
      setShown(fresh[0]);
    }
  }, [items, shown]);

  const close = useCallback(() => {
    if (shown) {
      markSeen(shown.startsAt);
    }
    setShown(null);
  }, [shown]);

  return (
    <Sheet label="What's new" onClose={close} open={shown !== null}>
      {shown ? (
        <>
          <span className="text-xs font-extrabold tracking-[0.15em]">
            WHAT'S NEW
          </span>
          <h2 className="font-display text-[26px] leading-tight">
            {shown.title}
          </h2>
          {shown.imageUrl ? (
            // biome-ignore lint/performance/noImgElement: Convex storage URLs aren't known to next/image at build time
            <img
              alt=""
              className="border-ink h-auto w-full rounded-xl border-3"
              height={240}
              src={shown.imageUrl}
              width={480}
            />
          ) : null}
          <Markdown text={shown.body} />
          <Button block onClick={close} raised tone="coral">
            Nice!
          </Button>
        </>
      ) : null}
    </Sheet>
  );
}

/** Pops up the newest announcement once per player (per device). */
export function WhatsNew() {
  return hasBackend ? <Live /> : null;
}
