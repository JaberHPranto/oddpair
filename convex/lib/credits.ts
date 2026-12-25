import { ConvexError } from "convex/values";
import { dhakaMonth } from "../../src/lib/dhaka-time";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { getAiConfig } from "./config";

export interface Balance {
  bonus: number;
  month: string;
  monthlyLeft: number;
}

/** The balance as it stands now, applying this month's reset without writing. */
export async function readBalance(
  ctx: QueryCtx,
  userId: Id<"users">
): Promise<Balance> {
  const [row, config] = await Promise.all([
    ctx.db
      .query("creditBalances")
      .withIndex("user", (q) => q.eq("userId", userId))
      .unique(),
    getAiConfig(ctx),
  ]);
  const month = dhakaMonth(Date.now());
  if (!row || row.month !== month) {
    return {
      month,
      monthlyLeft: config.monthlyAllowance,
      bonus: row?.bonus ?? 0,
    };
  }
  return { month, monthlyLeft: row.monthlyLeft, bonus: row.bonus };
}

/** Loads (and if needed resets) the balance row. No rollover of monthly credits. */
async function loadRow(
  ctx: MutationCtx,
  userId: Id<"users">
): Promise<Doc<"creditBalances">> {
  const month = dhakaMonth(Date.now());
  const row = await ctx.db
    .query("creditBalances")
    .withIndex("user", (q) => q.eq("userId", userId))
    .unique();
  if (row && row.month === month) {
    return row;
  }
  const { monthlyAllowance } = await getAiConfig(ctx);
  const now = Date.now();
  if (row) {
    await ctx.db.patch(row._id, { month, monthlyLeft: monthlyAllowance });
  }
  const id =
    row?._id ??
    (await ctx.db.insert("creditBalances", {
      userId,
      month,
      monthlyLeft: monthlyAllowance,
      bonus: 0,
    }));
  await ctx.db.insert("creditLedger", {
    userId,
    kind: "monthly",
    fromMonthly: monthlyAllowance,
    fromBonus: 0,
    note: `Allowance for ${month}`,
    at: now,
  });
  return (await ctx.db.get(id)) as Doc<"creditBalances">;
}

/** Spends monthly credits first, then bonus. Throws if there aren't enough. */
export async function spendCredits(
  ctx: MutationCtx,
  userId: Id<"users">,
  amount: number,
  aiCallId: Id<"aiCalls">
) {
  const row = await loadRow(ctx, userId);
  if (row.monthlyLeft + row.bonus < amount) {
    throw new ConvexError({ code: "NOT_ENOUGH_CREDITS" });
  }
  const fromMonthly = Math.min(row.monthlyLeft, amount);
  const fromBonus = amount - fromMonthly;
  await ctx.db.patch(row._id, {
    monthlyLeft: row.monthlyLeft - fromMonthly,
    bonus: row.bonus - fromBonus,
  });
  await ctx.db.insert("creditLedger", {
    userId,
    kind: "spend",
    fromMonthly: -fromMonthly,
    fromBonus: -fromBonus,
    aiCallId,
    at: Date.now(),
  });
}

/** Gives back exactly what an AI call took, to the same buckets. Idempotent. */
export async function refundCredits(ctx: MutationCtx, aiCallId: Id<"aiCalls">) {
  const rows = await ctx.db
    .query("creditLedger")
    .withIndex("aiCall", (q) => q.eq("aiCallId", aiCallId))
    .collect();
  const spend = rows.find((entry) => entry.kind === "spend");
  if (!spend || rows.some((entry) => entry.kind === "refund")) {
    return;
  }
  const row = await loadRow(ctx, spend.userId);
  // Monthly credits from a past month are gone; refund those as bonus.
  const sameMonth = row.month === dhakaMonth(spend.at);
  const backToMonthly = sameMonth ? -spend.fromMonthly : 0;
  const backToBonus = -spend.fromBonus + (sameMonth ? 0 : -spend.fromMonthly);
  await ctx.db.patch(row._id, {
    monthlyLeft: row.monthlyLeft + backToMonthly,
    bonus: row.bonus + backToBonus,
  });
  await ctx.db.insert("creditLedger", {
    userId: spend.userId,
    kind: "refund",
    fromMonthly: backToMonthly,
    fromBonus: backToBonus,
    aiCallId,
    at: Date.now(),
  });
}

/** Super user: add (or with a negative amount, remove) bonus credits. */
export async function adjustBonus(
  ctx: MutationCtx,
  userId: Id<"users">,
  amount: number,
  by: Id<"users">,
  note?: string
) {
  const row = await loadRow(ctx, userId);
  const next = Math.max(0, row.bonus + amount);
  await ctx.db.patch(row._id, { bonus: next });
  await ctx.db.insert("creditLedger", {
    userId,
    kind: amount >= 0 ? "grant" : "remove",
    fromMonthly: 0,
    fromBonus: next - row.bonus,
    by,
    note,
    at: Date.now(),
  });
  return next;
}
