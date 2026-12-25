"use client";

import { useMutation, useQuery } from "convex/react";
import { useCallback } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Panel, SmallButton, Table, when } from "./kit";

function Verdict({ id }: { id: Id<"moderationQueue"> }) {
  const resolve = useMutation(api.admin.abuse.resolve);
  const ok = useCallback(
    () => resolve({ id, verdict: "ok" }).catch(() => undefined),
    [id, resolve]
  );
  const removed = useCallback(
    () => resolve({ id, verdict: "removed" }).catch(() => undefined),
    [id, resolve]
  );
  return (
    <span className="flex gap-1">
      <SmallButton onClick={ok} tone="mint">
        Fine
      </SmallButton>
      <SmallButton onClick={removed} tone="coral">
        Bad
      </SmallButton>
    </span>
  );
}

/** Moderation queue, blocked requests and new-account signals. Limits are under Settings. */
export function AbuseTab() {
  const data = useQuery(api.admin.abuse.overview);
  if (!data) {
    return <p className="font-bold">Loading…</p>;
  }
  return (
    <div className="flex flex-col gap-4">
      <Panel title={`Moderation queue (${data.queue.length})`}>
        <Table
          empty="Nothing flagged."
          head={["When", "Reason", "Text", ""]}
          rows={data.queue.map((item) => [
            when(item.at),
            item.reason,
            <span className="whitespace-pre-wrap" key={item.id}>
              {item.text.slice(0, 400)}
            </span>,
            <Verdict id={item.id} key={`${item.id}-v`} />,
          ])}
        />
      </Panel>
      <Panel title="New accounts (7 days)">
        <Table
          empty="No new players."
          head={["Player", "Joined", "Games", "Reactions today", "Blocked"]}
          rows={data.signals.map((row) => [
            `@${row.username ?? "—"}`,
            when(row.createdAt),
            row.games,
            row.reactionsToday,
            row.blocked,
          ])}
        />
      </Panel>
      <Panel title="Blocked requests">
        <Table
          empty="Nothing blocked."
          head={["When", "Kind", "Player", "Detail"]}
          rows={data.events.map((event) => [
            when(event.at),
            event.kind,
            event.user ?? "—",
            event.detail ?? "",
          ])}
        />
      </Panel>
    </div>
  );
}
