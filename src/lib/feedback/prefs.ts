/**
 * Sound and haptic preferences for the whole app. `SettingsSync` copies the
 * account settings in here, so every playSound/vibrate call respects them.
 */
const prefs = { sounds: true, haptics: true };

export function setFeedbackPrefs(next: Partial<typeof prefs>) {
  Object.assign(prefs, next);
}

export function feedbackPrefs(): Readonly<typeof prefs> {
  return prefs;
}
