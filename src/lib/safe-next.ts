/** Only same-site paths are allowed as `?next=` targets (no open redirects). */
export function safeNext(
  raw: string | null | undefined,
  fallback = "/play"
): string {
  if (!raw?.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return fallback;
  }
  return raw;
}
