/** Hour of day (0–23) at `now` in an IANA time zone; falls back to UTC. */
export function hourIn(timeZone: string | undefined, now: number): number {
  try {
    const text = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone,
    }).format(now);
    return Number.parseInt(text, 10) % 24;
  } catch {
    return new Date(now).getUTCHours();
  }
}

/** True inside quiet hours. Wraps past midnight (22 → 7 means 22:00–06:59). */
export function isQuiet(
  start: number | undefined,
  end: number | undefined,
  timeZone: string | undefined,
  now: number
): boolean {
  if (start === undefined || end === undefined || start === end) {
    return false;
  }
  const hour = hourIn(timeZone, now);
  return start < end
    ? hour >= start && hour < end
    : hour >= start || hour < end;
}
