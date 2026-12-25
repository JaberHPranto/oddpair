import type { AiConfig } from "../../src/lib/ai/config";
import { AI_DEFAULTS, CREDIT_COSTS } from "../../src/lib/ai/config";
import type { QueryCtx } from "../_generated/server";

/** AI settings: code defaults, overridden by `appConfig` rows from the admin console. */
export async function getAiConfig(ctx: QueryCtx): Promise<AiConfig> {
  const rows = await ctx.db.query("appConfig").take(100);
  const overrides = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  return {
    monthlyAllowance: num(
      overrides.monthlyAllowance,
      AI_DEFAULTS.monthlyAllowance
    ),
    monthlyBudgetUsd: num(
      overrides.monthlyBudgetUsd,
      AI_DEFAULTS.monthlyBudgetUsd
    ),
    alertAt: AI_DEFAULTS.alertAt,
    requestsPerHour: num(
      overrides.requestsPerHour,
      AI_DEFAULTS.requestsPerHour
    ),
    killSwitch: overrides.killSwitch === true,
    models:
      Array.isArray(overrides.models) && overrides.models.length > 0
        ? overrides.models
        : AI_DEFAULTS.models,
    maxOutputTokens: num(
      overrides.maxOutputTokens,
      AI_DEFAULTS.maxOutputTokens
    ),
  };
}

function num(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : fallback;
}

/** Credits for one AI step; the admin can override per game. */
export async function creditCost(
  ctx: QueryCtx,
  gameId: keyof typeof CREDIT_COSTS,
  purpose: "start" | "turn"
) {
  const row = await ctx.db
    .query("appConfig")
    .withIndex("key", (q) => q.eq("key", "creditCosts"))
    .unique();
  const override = (
    row?.value as Record<string, Record<string, number>> | undefined
  )?.[gameId]?.[purpose];
  return typeof override === "number" && override >= 0
    ? override
    : CREDIT_COSTS[gameId][purpose];
}
