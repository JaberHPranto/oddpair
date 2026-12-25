import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { audit } from "../lib/audit";
import { requireSuperUser } from "../lib/viewer";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const vAudience = v.union(
  v.literal("all"),
  v.literal("players"),
  v.literal("guests")
);

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperUser(ctx);
    const rows = await ctx.db.query("announcements").order("desc").take(100);
    return await Promise.all(
      rows.map(async ({ _id, _creationTime, imageId, ...rest }) => ({
        id: _id,
        ...rest,
        imageUrl: imageId ? await ctx.storage.getUrl(imageId) : null,
      }))
    );
  },
});

/** Upload URL for an announcement image (checked again on save). */
export const uploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireSuperUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const save = mutation({
  args: {
    id: v.optional(v.id("announcements")),
    title: v.string(),
    body: v.string(),
    imageId: v.optional(v.id("_storage")),
    audience: vAudience,
    startsAt: v.number(),
    endsAt: v.optional(v.number()),
    pinned: v.boolean(),
  },
  handler: async (ctx, { id, ...args }) => {
    const admin = await requireSuperUser(ctx);
    const title = args.title.trim().slice(0, 100);
    const body = args.body.trim().slice(0, 4000);
    if (!(title && body)) {
      throw new ConvexError({
        code: "INVALID",
        message: "Add a title and some text",
      });
    }
    if (args.endsAt !== undefined && args.endsAt <= args.startsAt) {
      throw new ConvexError({
        code: "INVALID",
        message: "It must end after it starts",
      });
    }
    if (args.imageId) {
      const meta = await ctx.db.system.get(args.imageId);
      const type = meta?.contentType ?? "";
      if (
        !(meta && type.startsWith("image/")) ||
        type === "image/svg+xml" ||
        meta.size > MAX_IMAGE_BYTES
      ) {
        await ctx.storage.delete(args.imageId);
        throw new ConvexError({
          code: "INVALID_IMAGE",
          message: "Use a PNG, JPG, WebP or GIF under 2 MB",
        });
      }
    }
    const row = { ...args, title, body, createdBy: admin._id, at: Date.now() };
    const saved = id ?? (await ctx.db.insert("announcements", row));
    if (id) {
      await ctx.db.patch(id, row);
    }
    await audit(
      ctx,
      admin._id,
      id ? "announcement.update" : "announcement.create",
      saved,
      { title }
    );
    return saved;
  },
});

export const remove = mutation({
  args: { id: v.id("announcements") },
  handler: async (ctx, { id }) => {
    const admin = await requireSuperUser(ctx);
    const row = await ctx.db.get(id);
    if (row?.imageId) {
      await ctx.storage.delete(row.imageId);
    }
    await ctx.db.delete(id);
    await audit(ctx, admin._id, "announcement.remove", id);
  },
});
