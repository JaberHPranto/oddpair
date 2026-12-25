"use client";

import { useMutation, useQuery } from "convex/react";
import { useCallback } from "react";
import { setFeedbackPrefs } from "@/lib/feedback/prefs";
import { api } from "../../../convex/_generated/api";

export interface Settings {
  haptics: boolean;
  music: boolean;
  notifications: boolean;
  quietEnd?: number;
  quietStart?: number;
  showOnLeaderboard: boolean;
  sounds: boolean;
  timeZone?: string;
}

type Patch = Partial<Omit<Settings, "quietStart" | "quietEnd">> & {
  quietStart?: number | null;
  quietEnd?: number | null;
};

/** Account settings with optimistic saving (players only). */
export function useSettings() {
  const viewer = useQuery(api.users.viewer);
  const save = useMutation(api.users.updateSettings).withOptimisticUpdate(
    (store, { patch }) => {
      const current = store.getQuery(api.users.viewer, {});
      if (current) {
        const settings = { ...current.settings } as Settings;
        for (const [key, value] of Object.entries(patch)) {
          if (value !== undefined) {
            (settings as unknown as Record<string, unknown>)[key] =
              value ?? undefined;
          }
        }
        store.setQuery(api.users.viewer, {}, { ...current, settings });
      }
    }
  );
  const update = useCallback(
    (patch: Patch) => {
      if (patch.sounds !== undefined || patch.haptics !== undefined) {
        setFeedbackPrefs({ sounds: patch.sounds, haptics: patch.haptics });
      }
      save({ patch }).catch(() => undefined);
    },
    [save]
  );
  const settings = (viewer?.settings ?? null) as Settings | null;
  return { settings, update, canSave: viewer?.kind === "player" };
}
