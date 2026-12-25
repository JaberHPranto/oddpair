import { v } from "convex/values";
import { dhakaMonth } from "../../src/lib/dhaka-time";
import type { Doc } from "../_generated/dataModel";
import { query } from "../_generated/server";
import { aiAvailability } from "../lib/budget";
import { requireSuperUser } from "../lib/viewer";

interface Group {
  calls: number;
  completionTokens: number;
  costUsd: number;
  credits: number;
  failed: number;
  promptTokens: number;
}

function tally(group: Group, call: Doc<"aiCalls">) {
  const charged = call.status === "done" || call.status === "cached";
  group.calls += 1;
  group.promptTokens += call.promptTokens ?? 0;
  group.completionTokens += call.completionTokens ?? 0;
  group.costUsd += call.costUsd ?? 0;
  group.credits += charged ? call.credits : 0;
  group.failed += call.status === "failed" || call.status === "flagged" ? 1 : 0;
}

const empty = (): Group => ({
  calls: 0,
  promptTokens: 0,
  completionTokens: 0,
  costUsd: 0,
  credits: 0,
  failed: 0,
});

/** AI spend for a month, by game and by model, with cost per credit. */
export const costs = query({
  args: { month: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireSuperUser(ctx);
    const month = args.month ?? dhakaMonth(Date.now());
    const calls = await ctx.db
      .query("aiCalls")
      .withIndex("month", (q) => q.eq("month", month))
      .take(20_000);
    const byGame = new Map<string, Group>();
    const byModel = new Map<string, Group>();
    const total = empty();
    for (const call of calls) {
      const model = call.model ?? "?";
      const game = byGame.get(call.gameId) ?? empty();
      const perModel = byModel.get(model) ?? empty();
      for (const group of [total, game, perModel]) {
        tally(group, call);
      }
      byGame.set(call.gameId, game);
      byModel.set(model, perModel);
    }
    const perCredit = (group: Group) =>
      group.credits > 0 ? group.costUsd / group.credits : 0;
    return {
      month,
      status: await aiAvailability(ctx),
      total: { ...total, costPerCredit: perCredit(total) },
      byGame: [...byGame.entries()].map(([gameId, group]) => ({
        gameId,
        ...group,
        costPerCredit: perCredit(group),
      })),
      byModel: [...byModel.entries()].map(([model, group]) => ({
        model,
        ...group,
        costPerCredit: perCredit(group),
      })),
    };
  },
});
