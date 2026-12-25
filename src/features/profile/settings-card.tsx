"use client";

import { useMutation } from "convex/react";
import type { ChangeEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Toggle } from "@/components/ui/toggle";
import type { Settings } from "@/features/accounts/use-settings";
import { useSettings } from "@/features/accounts/use-settings";
import { vibrate } from "@/lib/feedback/haptics";
import { playSound, startMusic, stopMusic } from "@/lib/feedback/sound";
import { api } from "../../../convex/_generated/api";
import {
  currentSubscription,
  pushSupported,
  subscribeToPush,
} from "../notifications/push-client";

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const PREVIEW: Settings = {
  sounds: true,
  music: false,
  haptics: true,
  showOnLeaderboard: true,
  notifications: true,
};

function Row({
  label,
  note,
  children,
}: {
  label: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 py-1">
      <span className="flex flex-col">
        <span className="text-sm font-bold">{label}</span>
        {note ? (
          <span className="text-ink-muted text-xs font-semibold">{note}</span>
        ) : null}
      </span>
      {children}
    </div>
  );
}

function PushRow() {
  const subscribe = useMutation(api.subscriptions.subscribe);
  const [state, setState] = useState<
    "checking" | "on" | "off" | "unsupported" | "blocked"
  >("checking");
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    if (!(pushSupported() && key)) {
      setState("unsupported");
      return;
    }
    currentSubscription().then((subscription) =>
      setState(subscription ? "on" : "off")
    );
  }, [key]);

  const enable = useCallback(async () => {
    if (!key) {
      return;
    }
    const subscription = await subscribeToPush(key).catch(() => null);
    if (!subscription) {
      setState("blocked");
      return;
    }
    await subscribe(subscription);
    setState("on");
  }, [key, subscribe]);

  if (state === "unsupported") {
    return (
      <p className="text-ink-muted py-2 text-xs font-semibold">
        Push isn't available in this browser. On iPhone, add OddPair to your
        Home Screen first.
      </p>
    );
  }
  if (state === "on") {
    return (
      <p className="py-2 text-sm font-bold">✓ This device gets notifications</p>
    );
  }
  return (
    <div className="flex flex-col gap-1 py-2">
      <Button onClick={enable} tone="paper">
        Turn on notifications on this device
      </Button>
      {state === "blocked" ? (
        <p className="text-coral-text text-xs font-bold">
          Notifications are blocked. Allow them in your browser settings.
        </p>
      ) : null}
    </div>
  );
}

function QuietHours({
  settings,
  update,
}: {
  settings: Settings;
  update: ReturnType<typeof useSettings>["update"];
}) {
  const on =
    settings.quietStart !== undefined && settings.quietEnd !== undefined;
  const toggle = useCallback(
    (next: boolean) =>
      update(
        next
          ? { quietStart: 22, quietEnd: 7 }
          : { quietStart: null, quietEnd: null }
      ),
    [update]
  );
  const onStart = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      update({ quietStart: Number(event.target.value) }),
    [update]
  );
  const onEnd = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      update({ quietEnd: Number(event.target.value) }),
    [update]
  );
  const select =
    "border-ink rounded-full border-3 bg-white px-3 py-1 font-bold";
  return (
    <>
      <Row label="Quiet hours" note="No pushes during these hours">
        <Toggle checked={on} label="Quiet hours" onCheckedChange={toggle} />
      </Row>
      {on ? (
        <div className="flex items-center gap-2 pb-2 text-sm font-bold">
          From
          <select
            aria-label="Quiet hours start"
            className={select}
            onChange={onStart}
            value={settings.quietStart}
          >
            {HOURS.map((hour) => (
              <option key={hour} value={hour}>{`${hour}:00`}</option>
            ))}
          </select>
          to
          <select
            aria-label="Quiet hours end"
            className={select}
            onChange={onEnd}
            value={settings.quietEnd}
          >
            {HOURS.map((hour) => (
              <option key={hour} value={hour}>{`${hour}:00`}</option>
            ))}
          </select>
        </div>
      ) : null}
    </>
  );
}

function SettingsBody({
  settings,
  update,
  canSave,
}: ReturnType<typeof useSettings> & { settings: Settings }) {
  const onSounds = useCallback(
    (next: boolean) => {
      update({ sounds: next });
      playSound("tap", { enabled: next });
    },
    [update]
  );
  const onHaptics = useCallback(
    (next: boolean) => {
      update({ haptics: next });
      vibrate("tap", { enabled: next });
    },
    [update]
  );
  const onMusic = useCallback(
    (next: boolean) => {
      update({ music: next });
      if (next) {
        startMusic();
      } else {
        stopMusic();
      }
    },
    [update]
  );
  const onRanks = useCallback(
    (next: boolean) => update({ showOnLeaderboard: next }),
    [update]
  );
  const onPush = useCallback(
    (next: boolean) => update({ notifications: next }),
    [update]
  );

  return (
    <div className="divide-ink flex flex-col divide-y-2 divide-dashed">
      <Row label="Sounds">
        <Toggle
          checked={settings.sounds}
          label="Sounds"
          onCheckedChange={onSounds}
        />
      </Row>
      <Row label="Haptics" note="Android only">
        <Toggle
          checked={settings.haptics}
          label="Haptics"
          onCheckedChange={onHaptics}
        />
      </Row>
      <Row label="Music">
        <Toggle
          checked={settings.music}
          label="Music"
          onCheckedChange={onMusic}
        />
      </Row>
      {canSave ? (
        <>
          <Row label="Show me on leaderboards">
            <Toggle
              checked={settings.showOnLeaderboard}
              label="Show me on leaderboards"
              onCheckedChange={onRanks}
            />
          </Row>
          <Row
            label="Notifications"
            note="Your turn, challenges, daily question, reactions"
          >
            <Toggle
              checked={settings.notifications}
              label="Notifications"
              onCheckedChange={onPush}
            />
          </Row>
          {settings.notifications ? <PushRow /> : null}
          {settings.notifications ? (
            <QuietHours settings={settings} update={update} />
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function LiveSettings() {
  const state = useSettings();
  return state.settings ? (
    <SettingsBody {...state} settings={state.settings} />
  ) : null;
}

function PreviewSettings() {
  const [settings, setSettings] = useState(PREVIEW);
  const update = useCallback(
    (patch: Partial<Settings>) =>
      setSettings((current) => ({ ...current, ...patch })),
    []
  );
  return (
    <SettingsBody
      canSave={false}
      settings={settings}
      update={update as never}
    />
  );
}

/** Settings saved to the account (sound, music, ranks, notifications, quiet hours). */
export function SettingsCard() {
  useEffect(() => stopMusic, []);
  return (
    <Card className="px-4 py-1" shadow="md" tone="paper">
      {hasBackend ? <LiveSettings /> : <PreviewSettings />}
    </Card>
  );
}
