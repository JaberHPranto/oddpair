"use client";

import { useQuery } from "convex/react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/chip";
import { api } from "../../../convex/_generated/api";
import { useAiResting } from "./credits-card";

function LiveBadge() {
  const resting = useAiResting();
  return <Pill tone={resting ? "paper" : "grape"}>{resting ?? "AI ✦"}</Pill>;
}

/** Small "AI" pill on game cards; shows "Resting until …" when AI is off. */
export function AiBadge() {
  return hasBackend ? <LiveBadge /> : <Pill tone="grape">AI ✦</Pill>;
}

/** Cost line on the setup screen; reports whether the host can start. */
export function useAiStart(gameId: "story-spark") {
  const data = useQuery(api.credits.mine);
  if (!data) {
    return { ready: false, note: null };
  }
  const cost = data.costs[gameId];
  if (!data.ai.available) {
    return {
      ready: false,
      note: "AI games are resting right now. Your credits are safe.",
    };
  }
  if (!data.signedIn) {
    return { ready: false, note: "Log in to play AI games." };
  }
  const total = data.monthlyLeft + data.bonus;
  if (total < cost.start) {
    return {
      ready: false,
      note: `You need ${cost.start} credits to start and have ${total}. Credits refill on the 1st.`,
    };
  }
  return {
    ready: true,
    note: `Costs ${cost.start} credits to start and ${cost.turn} per turn, from your ${total}. You pay; the other player never does.`,
  };
}

export function AiCostNote({ note }: { note: string | null }) {
  return note ? (
    <Card className="p-3 text-sm font-bold" shadow="sm" tone="grape">
      ✦ {note}
    </Card>
  ) : null;
}
