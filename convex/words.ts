import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireSuperUser } from "./lib/viewer";

const WORD = /^[a-z]{2,20}$/u;

function normalisePair(first: string, second: string) {
  const a = first.trim().toLowerCase();
  const b = second.trim().toLowerCase();
  if (!(WORD.test(a) && WORD.test(b))) {
    throw new ConvexError({ code: "INVALID_WORDS" });
  }
  return `${a} ${b}`;
}

/** Super user: custom Word Chain pairs. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperUser(ctx);
    const rows = await ctx.db.query("customWords").order("desc").take(2000);
    return rows.map((row) => ({ id: row._id, pair: row.pair }));
  },
});

export const add = mutation({
  args: { first: v.string(), second: v.string() },
  handler: async (ctx, args) => {
    const user = await requireSuperUser(ctx);
    const pair = normalisePair(args.first, args.second);
    const existing = await ctx.db
      .query("customWords")
      .withIndex("pair", (q) => q.eq("pair", pair))
      .unique();
    if (!existing) {
      await ctx.db.insert("customWords", { pair, addedBy: user._id });
    }
    return pair;
  },
});

export const remove = mutation({
  args: { id: v.id("customWords") },
  handler: async (ctx, { id }) => {
    await requireSuperUser(ctx);
    await ctx.db.delete(id);
  },
});
