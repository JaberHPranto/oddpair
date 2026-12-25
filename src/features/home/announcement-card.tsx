"use client";

import { useQuery } from "convex/react";
import { Card } from "@/components/ui/card";
import { Markdown } from "@/components/ui/markdown";
import { api } from "../../../convex/_generated/api";

/** Pinned announcements stay on Home; new unpinned ones pop up in What's new. */
export function AnnouncementCard() {
  const items = useQuery(api.announcements.current) ?? [];
  const pinned = items.find((item) => item.pinned);
  if (!pinned) {
    return null;
  }
  return (
    <Card className="flex flex-col gap-2 p-4" tone="mint">
      <h2 className="font-heading text-lg leading-tight font-extrabold">
        📣 {pinned.title}
      </h2>
      {pinned.imageUrl ? (
        // biome-ignore lint/performance/noImgElement: Convex storage URLs aren't known to next/image at build time
        <img
          alt=""
          className="border-ink h-auto w-full rounded-xl border-3"
          height={240}
          src={pinned.imageUrl}
          width={480}
        />
      ) : null}
      <Markdown text={pinned.body} />
    </Card>
  );
}
