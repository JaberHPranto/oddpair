"use client";

import { useEffect } from "react";
import { setFeedbackPrefs } from "@/lib/feedback/prefs";
import { useSettings } from "./use-settings";

/** Applies account settings app-wide and records the player's time zone once. */
export function SettingsSync() {
  const { settings, update, canSave } = useSettings();

  useEffect(() => {
    if (settings) {
      setFeedbackPrefs({ sounds: settings.sounds, haptics: settings.haptics });
    }
  }, [settings]);

  useEffect(() => {
    if (!(canSave && settings) || settings.timeZone) {
      return;
    }
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    if (timeZone) {
      update({ timeZone });
    }
  }, [canSave, settings, update]);

  return null;
}
