"use client";

import { useQuery } from "convex/react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/chip";
import { ProgressBar } from "@/components/ui/progress-bar";
import { api } from "../../../convex/_generated/api";

function formatDate(time: number) {
  return new Date(time).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Dhaka",
  });
}

function Body({
  monthlyLeft,
  bonus,
  resetsAt,
  resting,
}: {
  monthlyLeft: number;
  bonus: number;
  resetsAt: number | null;
  resting: string | null;
}) {
  return (
    <Card className="flex flex-col gap-2 px-4 py-3.5" tone="sun">
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-extrabold tracking-[0.15em]">
          AI CREDITS
        </span>
        <Pill tone="paper">+{bonus} bonus</Pill>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-display text-[38px] leading-none">
          {monthlyLeft}
        </span>
        <span className="font-extrabold">/ 20 this month</span>
      </div>
      <ProgressBar
        label="AI credits left this month"
        max={20}
        value={Math.min(20, monthlyLeft)}
      />
      <span className="text-xs font-semibold">
        {resetsAt
          ? `Refills to 20 on ${formatDate(resetsAt)}. Bonus credits never expire.`
          : null}
      </span>
      {resting ? <p className="text-sm font-extrabold">{resting}</p> : null}
    </Card>
  );
}

function Live() {
  const data = useQuery(api.credits.mine);
  if (!data?.signedIn) {
    return null;
  }
  let resting: string | null = null;
  if (!data.ai.available) {
    resting =
      data.ai.reason === "budget" && data.ai.restingUntil
        ? `AI games are resting until ${formatDate(data.ai.restingUntil)}.`
        : "AI games are paused right now.";
  }
  return (
    <Body
      bonus={data.bonus}
      monthlyLeft={data.monthlyLeft}
      resetsAt={data.resetsAt}
      resting={resting}
    />
  );
}

/** Credit balance on Profile. */
export function CreditsCard() {
  return hasBackend ? (
    <Live />
  ) : (
    <Body bonus={0} monthlyLeft={20} resetsAt={null} resting={null} />
  );
}

/** "resting until 1 Jan" text for AI game cards, or null when AI is on. */
export function useAiResting(): string | null {
  const data = useQuery(api.credits.mine);
  if (!data || data.ai.available) {
    return null;
  }
  return data.ai.reason === "budget" && data.ai.restingUntil
    ? `Resting until ${formatDate(data.ai.restingUntil)}`
    : "Paused";
}
