import { query } from "./_generated/server";
import { getViewer } from "./lib/viewer";

/** Announcements live right now for the viewer's audience, pinned first. */
export const current = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    const audience = user && !user.isAnonymous ? "players" : "guests";
    const now = Date.now();
    const rows = await ctx.db
      .query("announcements")
      .withIndex("startsAt", (q) => q.lte("startsAt", now))
      .order("desc")
      .take(30);
    const live = rows.filter(
      (row) =>
        (row.endsAt === undefined || row.endsAt > now) &&
        (row.audience === "all" || row.audience === audience)
    );
    live.sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.startsAt - a.startsAt
    );
    return await Promise.all(
      live.slice(0, 10).map(async (row) => ({
        id: row._id,
        title: row.title,
        body: row.body,
        pinned: row.pinned,
        startsAt: row.startsAt,
        imageUrl: row.imageId ? await ctx.storage.getUrl(row.imageId) : null,
      }))
    );
  },
});
