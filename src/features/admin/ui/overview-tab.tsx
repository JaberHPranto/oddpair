"use client";

import { useQuery } from "convex/react";
import { ProgressBar } from "@/components/ui/progress-bar";
import { api } from "../../../../convex/_generated/api";
import { Panel, Stat, usd } from "./kit";

export function OverviewTab() {
  const stats = useQuery(api.admin.overview.stats);
  if (!stats) {
    return <p className="font-bold">Loading…</p>;
  }
  const { ai } = stats;
  const joinRate = stats.invitesSent30
    ? Math.round((stats.invitesJoined30 / stats.invitesSent30) * 100)
    : 0;
  return (
    <div className="flex flex-col gap-4">
      <Panel title={`AI spend · ${stats.month}`}>
        <div className="flex items-baseline justify-between">
          <span className="font-display text-3xl">
            {usd(ai.spentUsd)}{" "}
            <span className="text-base">of {usd(ai.budgetUsd)}</span>
          </span>
          <span className="font-extrabold">
            {ai.available ? "AI on" : `AI off (${ai.reason})`}
          </span>
        </div>
        <ProgressBar
          label="AI budget used"
          max={ai.budgetUsd || 1}
          value={Math.min(ai.spentUsd, ai.budgetUsd)}
        />
      </Panel>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          label="Credits spent"
          note="This month, after refunds"
          value={stats.creditsSpent}
        />
        <Stat
          label="Players"
          note={`${stats.guests} guests`}
          value={stats.players}
        />
        <Stat
          label="Sign-ups"
          note={`${stats.signups30} in 30 days`}
          value={stats.signups7}
        />
        <Stat
          label="Active duos"
          note={`${stats.totalDuos} total, 7 days`}
          value={stats.activeDuos7}
        />
        <Stat
          label="Invites sent"
          note="Last 30 days"
          value={stats.invitesSent30}
        />
        <Stat
          label="Invites joined"
          note={`${joinRate}% joined`}
          value={stats.invitesJoined30}
        />
      </div>
    </div>
  );
}
