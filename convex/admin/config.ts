import { ConvexError, v } from "convex/values";
import {
  CONFIG_FIELDS,
  validateConfig,
} from "../../src/features/admin/config-schema";
import { GAMES } from "../../src/features/games/catalog";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { audit } from "../lib/audit";
import { requireSuperUser } from "../lib/viewer";
import { vGameId } from "../schema";

/** Current values (or defaults) for every editable setting, with recent history. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperUser(ctx);
    const [rows, history] = await Promise.all([
      ctx.db.query("appConfig").take(200),
      ctx.db.query("configHistory").order("desc").take(50),
    ]);
    const values = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    return {
      fields: CONFIG_FIELDS.map((field) => ({
        ...field,
        value: field.key in values ? values[field.key] : field.default,
      })),
      history: history.map(({ _id, key, value, previous, at }) => ({
        id: _id,
        key,
        value,
        previous: previous ?? null,
        at,
      })),
    };
  },
});

async function write(
  ctx: MutationCtx,
  adminId: Parameters<typeof audit>[1],
  key: string,
  value: unknown
) {
  const existing = await ctx.db
    .query("appConfig")
    .withIndex("key", (q) => q.eq("key", key))
    .unique();
  const now = Date.now();
  await ctx.db.insert("configHistory", {
    key,
    value,
    previous: existing?.value,
    by: adminId,
    at: now,
  });
  if (existing) {
    await ctx.db.patch(existing._id, {
      value,
      updatedBy: adminId,
      updatedAt: now,
    });
  } else {
    await ctx.db.insert("appConfig", {
      key,
      value,
      updatedBy: adminId,
      updatedAt: now,
    });
  }
  await audit(ctx, adminId, "config.set", key, {
    value,
    previous: existing?.value ?? null,
  });
}

export const set = mutation({
  args: { key: v.string(), value: v.any() },
  handler: async (ctx, { key, value }) => {
    const admin = await requireSuperUser(ctx);
    const clean = validateConfig(key, value);
    if (clean === null) {
      throw new ConvexError({
        code: "INVALID_CONFIG",
        message: `That value isn't valid for ${key}`,
      });
    }
    await write(ctx, admin._id, key, clean);
  },
});

/** Puts a setting back to what it was before a change. */
export const rollback = mutation({
  args: { historyId: v.id("configHistory") },
  handler: async (ctx, { historyId }) => {
    const admin = await requireSuperUser(ctx);
    const entry = await ctx.db.get(historyId);
    if (!entry) {
      throw new ConvexError({ code: "NOT_FOUND" });
    }
    if (entry.previous === undefined) {
      const existing = await ctx.db
        .query("appConfig")
        .withIndex("key", (q) => q.eq("key", entry.key))
        .unique();
      if (existing) {
        await ctx.db.delete(existing._id);
      }
      await audit(ctx, admin._id, "config.rollback", entry.key, {
        to: "default",
      });
      return;
    }
    await write(ctx, admin._id, entry.key, entry.previous);
  },
});

/** Every game with its on/off switch and active session count. */
export const games = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperUser(ctx);
    const settings = await ctx.db.query("gameSettings").collect();
    return GAMES.map((game) => ({
      id: game.id,
      name: game.name,
      playable: game.playable,
      usesAi: game.usesAi,
      enabled: settings.find((row) => row.gameId === game.id)?.enabled ?? true,
    }));
  },
});

/** Turns a game on or off. Off also calls off its open and running games. */
export const setGameEnabled = mutation({
  args: { gameId: vGameId, enabled: v.boolean() },
  handler: async (ctx, { gameId, enabled }) => {
    const admin = await requireSuperUser(ctx);
    const row = await ctx.db
      .query("gameSettings")
      .withIndex("gameId", (q) => q.eq("gameId", gameId))
      .unique();
    if (row) {
      await ctx.db.patch(row._id, { enabled });
    } else {
      await ctx.db.insert("gameSettings", { gameId, enabled });
    }
    let ended = 0;
    if (!enabled) {
      const open = await ctx.db
        .query("sessions")
        .filter((q) =>
          q.and(
            q.eq(q.field("gameId"), gameId),
            q.or(
              q.eq(q.field("status"), "waiting"),
              q.eq(q.field("status"), "playing")
            )
          )
        )
        .take(1000);
      await Promise.all(
        open.map((session) =>
          ctx.db.patch(session._id, {
            status: "cancelled",
            finishedAt: Date.now(),
          })
        )
      );
      ended = open.length;
    }
    await audit(
      ctx,
      admin._id,
      enabled ? "game.enable" : "game.disable",
      gameId,
      { ended }
    );
    return { ended };
  },
});

/** The audit log, newest first. */
export const auditLog = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperUser(ctx);
    const rows = await ctx.db
      .query("auditLog")
      .withIndex("at")
      .order("desc")
      .take(200);
    return await Promise.all(
      rows.map(async (row) => {
        const actor = await ctx.db.get(row.actorId);
        return {
          id: row._id,
          actor: actor?.username ?? "?",
          action: row.action,
          target: row.target ?? null,
          detail: row.detail,
          at: row.at,
        };
      })
    );
  },
});
