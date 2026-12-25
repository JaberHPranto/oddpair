import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

/** Deletes a highlight and its photo once nobody keeps it. */
export async function dropIfOrphaned(
  ctx: MutationCtx,
  highlightId: Id<"highlights">
) {
  const left = await ctx.db
    .query("highlightMembers")
    .withIndex("highlight", (q) => q.eq("highlightId", highlightId))
    .first();
  if (left) {
    return;
  }
  const highlight = await ctx.db.get(highlightId);
  if (highlight?.photo) {
    await ctx.storage.delete(highlight.photo);
  }
  if (highlight) {
    await ctx.db.delete(highlightId);
  }
}

/** Same date a month ago, or null when that month is shorter. */
function monthAgo(day: string) {
  const [year, month, date] = day.split("-").map(Number) as [
    number,
    number,
    number,
  ];
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const days = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
  if (date > days) {
    return null;
  }
  return `${prevYear}-${String(prevMonth).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
}

/** "N years ago" / "A month ago" label for a day, relative to today. */
export function onThisDayLabel(day: string, today: string): string | null {
  if (day === monthAgo(today)) {
    return "A month ago today";
  }
  const years = Number(today.slice(0, 4)) - Number(day.slice(0, 4));
  if (years > 0 && day.slice(5) === today.slice(5)) {
    return years === 1 ? "A year ago today" : `${years} years ago today`;
  }
  return null;
}
