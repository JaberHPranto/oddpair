"use client";

import { useQuery } from "convex/react";
import { Card } from "@/components/ui/card";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

/** Memories from this date a month or a year ago. Hidden when there are none. */
export function OnThisDay({ partnerId }: { partnerId?: Id<"users"> }) {
  const items =
    useQuery(api.highlights.onThisDay, partnerId ? { partnerId } : {}) ?? [];
  if (items.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="on-this-day" className="flex flex-col gap-2">
      <h2 className="text-xs font-extrabold tracking-[0.15em]" id="on-this-day">
        ON THIS DAY
      </h2>
      {items.map((item) => (
        <Card className="flex gap-3 p-3" key={item.key} shadow="sm" tone="sun">
          {item.photoUrl ? (
            // biome-ignore lint/performance/noImgElement: Convex storage URL, already resized on upload
            <img
              alt=""
              className="border-ink size-16 shrink-0 rounded-xl border-3 object-cover"
              height={300}
              src={item.photoUrl}
              width={400}
            />
          ) : null}
          <div className="flex min-w-0 flex-col">
            <span className="text-xs font-extrabold">{item.label}</span>
            <span className="font-heading font-extrabold">
              {item.kind === "daily" ? "💬 " : "⭐ "}
              {item.title}
            </span>
            {item.lines.slice(0, 2).map((line) => (
              <span className="truncate text-sm" key={line}>
                {line}
              </span>
            ))}
          </div>
        </Card>
      ))}
    </section>
  );
}
