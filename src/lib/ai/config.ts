/**
 * AI and credit settings. Defaults live here; the admin console can override
 * the ones in `appConfig` (allowance, costs, budget, kill switch, model).
 */
export const AI_DEFAULTS = {
  monthlyAllowance: 20,
  /** Global AI spend cap per Dhaka month, in USD. */
  monthlyBudgetUsd: 5,
  /** Budget alerts to the super user, as fractions of the budget. */
  alertAt: [0.5, 0.8, 1] as number[],
  /** Per-player AI requests per hour. */
  requestsPerHour: 40,
  killSwitch: false,
  /** OpenRouter model slugs, tried in order. Pick after testing (see docs). */
  models: ["deepseek/deepseek-v4-flash", "z-ai/glm-5.3-flash"] as string[],
  maxOutputTokens: 400,
};

export type AiConfig = typeof AI_DEFAULTS;

/** Credits per AI step, per game. */
export const CREDIT_COSTS = {
  "story-spark": { start: 2, turn: 1 },
} as const;

export type AiGameId = keyof typeof CREDIT_COSTS;

/**
 * USD per million tokens, used only when OpenRouter doesn't report a cost.
 * Deliberately on the high side so the budget errs safe.
 */
const FALLBACK_PRICES: Record<string, { input: number; output: number }> = {
  "deepseek/deepseek-v4-flash": { input: 0.2, output: 0.4 },
  "z-ai/glm-5.3-flash": { input: 0.3, output: 1 },
};
const UNKNOWN_PRICE = { input: 2, output: 6 };

export function estimateCostUsd(
  model: string,
  promptTokens: number,
  completionTokens: number
): number {
  const price = FALLBACK_PRICES[model] ?? UNKNOWN_PRICE;
  return (
    (promptTokens * price.input + completionTokens * price.output) / 1_000_000
  );
}
