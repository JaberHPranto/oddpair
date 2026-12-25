import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { audit } from "../lib/audit";
import { requireSuperUser } from "../lib/viewer";

const LEADING_AT = /^@/u;

const KEY = /^[a-z][a-z0-9-]{1,40}$/u;

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperUser(ctx);
    const rows = await ctx.db.query("featureFlags").collect();
    return rows.map(({ _id, _creationTime, ...rest }) => ({
      id: _id,
      ...rest,
    }));
  },
});

export const save = mutation({
  args: {
    key: v.string(),
    enabled: v.boolean(),
    percentage: v.number(),
    roles: v.array(v.string()),
    usernames: v.array(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const admin = await requireSuperUser(ctx);
    if (!KEY.test(args.key) || args.percentage < 0 || args.percentage > 100) {
      throw new ConvexError({
        code: "INVALID_FLAG",
        message: "Use a lowercase key and 0–100%",
      });
    }
    const users = await Promise.all(
      args.usernames.map((name) =>
        ctx.db
          .query("users")
          .withIndex("usernameLower", (q) =>
            q.eq(
              "usernameLower",
              name.trim().toLowerCase().replace(LEADING_AT, "")
            )
          )
          .unique()
      )
    );
    const row = {
      key: args.key,
      enabled: args.enabled,
      percentage: Math.round(args.percentage),
      roles: args.roles.filter((role) =>
        ["superuser", "user", "guest"].includes(role)
      ),
      userIds: users.filter((user) => user !== null).map((user) => user._id),
      description: args.description?.slice(0, 200),
    };
    const existing = await ctx.db
      .query("featureFlags")
      .withIndex("key", (q) => q.eq("key", args.key))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, row);
    } else {
      await ctx.db.insert("featureFlags", row);
    }
    await audit(ctx, admin._id, "flag.save", args.key, row);
  },
});

export const remove = mutation({
  args: { id: v.id("featureFlags") },
  handler: async (ctx, { id }) => {
    const admin = await requireSuperUser(ctx);
    const row = await ctx.db.get(id);
    await ctx.db.delete(id);
    await audit(ctx, admin._id, "flag.remove", row?.key);
  },
});
