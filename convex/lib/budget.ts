import { dhakaMonth, nextDhakaMonthStart } from "../../src/lib/dhaka-time";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { getAiConfig } from "./config";
import { notifyUser } from "./notify";

export type AiAvailability =
  | { available: true }
  | {
      available: false;
      reason: "budget" | "kill-switch";
      restingUntil: number | null;
    };

async function budgetRow(ctx: QueryCtx, month: string) {
  return await ctx.db
    .query("aiBudget")
    .withIndex("month", (q) => q.eq("month", month))
    .unique();
}

/** Whether AI games are on right now for everyone. */
export async function aiAvailability(
  ctx: QueryCtx
): Promise<AiAvailability & { spentUsd: number; budgetUsd: number }> {
  const now = Date.now();
  const [config, row] = await Promise.all([
    getAiConfig(ctx),
    budgetRow(ctx, dhakaMonth(now)),
  ]);
  const spentUsd = row?.spentUsd ?? 0;
  const base = { spentUsd, budgetUsd: config.monthlyBudgetUsd };
  if (config.killSwitch) {
    return {
      ...base,
      available: false,
      reason: "kill-switch",
      restingUntil: null,
    };
  }
  if (spentUsd >= config.monthlyBudgetUsd) {
    return {
      ...base,
      available: false,
      reason: "budget",
      restingUntil: nextDhakaMonthStart(now),
    };
  }
  return { ...base, available: true };
}

/** Adds spend to this month's total and alerts the super user at 50/80/100%. */
export async function recordSpend(ctx: MutationCtx, usd: number) {
  const month = dhakaMonth(Date.now());
  const [config, row] = await Promise.all([
    getAiConfig(ctx),
    budgetRow(ctx, month),
  ]);
  const spentUsd = (row?.spentUsd ?? 0) + Math.max(0, usd);
  const sent = row?.alertsSent ?? [];
  const crossed = config.alertAt.filter(
    (fraction) =>
      !sent.includes(fraction) && spentUsd >= fraction * config.monthlyBudgetUsd
  );
  const alertsSent = [...sent, ...crossed];
  if (row) {
    await ctx.db.patch(row._id, { spentUsd, alertsSent });
  } else {
    await ctx.db.insert("aiBudget", { month, spentUsd, alertsSent });
  }
  if (crossed.length > 0) {
    const percent = Math.round(Math.max(...crossed) * 100);
    const admins = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("role"), "superuser"))
      .take(5);
    await Promise.all(
      admins.map((admin) =>
        notifyUser(ctx, {
          userId: admin._id,
          kind: "announcement",
          body:
            percent >= 100
              ? `AI budget used up ($${spentUsd.toFixed(2)}). AI games are off until the 1st.`
              : `AI spend is at ${percent}% of the monthly budget ($${spentUsd.toFixed(2)}).`,
          url: "/admin",
        })
      )
    );
  }
}
