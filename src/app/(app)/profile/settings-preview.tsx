"use client";

import { useState } from "react";
import { Toggle } from "@/components/ui/toggle";

export function SettingsPreview() {
  const [sounds, setSounds] = useState(true);
  const [leaderboard, setLeaderboard] = useState(true);

  return (
    <div className="divide-ink flex flex-col divide-y-2 divide-dashed">
      <div className="flex h-11 items-center justify-between">
        <span className="text-sm font-bold">Sounds &amp; haptics</span>
        <Toggle
          checked={sounds}
          label="Sounds and haptics"
          onCheckedChange={setSounds}
        />
      </div>
      <div className="flex h-11 items-center justify-between">
        <span className="text-sm font-bold">Show me on leaderboards</span>
        <Toggle
          checked={leaderboard}
          label="Show me on leaderboards"
          onCheckedChange={setLeaderboard}
        />
      </div>
    </div>
  );
}
