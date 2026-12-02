"use client";

import { useCallback, useEffect, useState } from "react";
import { Toggle } from "@/components/ui/toggle";
import { playSound, startMusic, stopMusic } from "@/lib/feedback/sound";

/** Settings are local for now; they move to the account in a later milestone. */
export function SettingsPreview() {
  const [sounds, setSounds] = useState(true);
  const [music, setMusic] = useState(false);
  const [leaderboard, setLeaderboard] = useState(true);

  const onSounds = useCallback((next: boolean) => {
    setSounds(next);
    playSound("tap", { enabled: next });
  }, []);

  const onMusic = useCallback((next: boolean) => {
    setMusic(next);
    if (next) {
      startMusic();
    } else {
      stopMusic();
    }
  }, []);

  useEffect(() => stopMusic, []);

  return (
    <div className="divide-ink flex flex-col divide-y-2 divide-dashed">
      <div className="flex h-11 items-center justify-between">
        <span className="text-sm font-bold">Sounds &amp; haptics</span>
        <Toggle
          checked={sounds}
          label="Sounds and haptics"
          onCheckedChange={onSounds}
        />
      </div>
      <div className="flex h-11 items-center justify-between">
        <span className="text-sm font-bold">Music</span>
        <Toggle checked={music} label="Music" onCheckedChange={onMusic} />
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
