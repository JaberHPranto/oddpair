/**
 * Settings the super user can edit in the admin console. The editor is
 * generated from this list, and the server validates against it.
 */
export type ConfigField =
  | {
      key: string;
      label: string;
      help: string;
      kind: "number";
      min: number;
      max: number;
      step?: number;
      default: number;
    }
  | {
      key: string;
      label: string;
      help: string;
      kind: "boolean";
      default: boolean;
    }
  | {
      key: string;
      label: string;
      help: string;
      kind: "list";
      default: string[];
    }
  | {
      key: string;
      label: string;
      help: string;
      kind: "costs";
      default: Record<string, { start: number; turn: number }>;
    };

export const CONFIG_FIELDS: readonly ConfigField[] = [
  {
    key: "monthlyAllowance",
    label: "Monthly credits",
    help: "Free AI credits each player gets on the 1st.",
    kind: "number",
    min: 0,
    max: 500,
    default: 20,
  },
  {
    key: "monthlyBudgetUsd",
    label: "AI budget (USD / month)",
    help: "AI games pause app-wide once this is spent.",
    kind: "number",
    min: 0,
    max: 500,
    step: 0.5,
    default: 5,
  },
  {
    key: "killSwitch",
    label: "AI kill switch",
    help: "Turns every AI game off right away.",
    kind: "boolean",
    default: false,
  },
  {
    key: "requestsPerHour",
    label: "AI requests per player per hour",
    help: "Rate limit for AI steps.",
    kind: "number",
    min: 1,
    max: 500,
    default: 40,
  },
  {
    key: "maxOutputTokens",
    label: "Max AI output tokens",
    help: "Longest reply the AI may write.",
    kind: "number",
    min: 100,
    max: 2000,
    default: 400,
  },
  {
    key: "models",
    label: "AI models (in order)",
    help: "OpenRouter model slugs; the first is tried first.",
    kind: "list",
    default: ["deepseek/deepseek-v4-flash", "z-ai/glm-5.3-flash"],
  },
  {
    key: "creditCosts",
    label: "Credit costs",
    help: "Credits per AI step, per game.",
    kind: "costs",
    default: { "story-spark": { start: 2, turn: 1 } },
  },
  {
    key: "reactionLimit",
    label: "Reactions per 30 s",
    help: "Per player.",
    kind: "number",
    min: 1,
    max: 100,
    default: 10,
  },
  {
    key: "reactionPacks",
    label: "Reaction packs on",
    help: "Pack ids shown in the tray (duo, mood).",
    kind: "list",
    default: ["duo", "mood"],
  },
];

const SLUG = /^[\w.-]+\/[\w.:-]+$/u;

/** Validates a value for a config key; returns the clean value or null. */
export function validateConfig(key: string, value: unknown): unknown {
  const field = CONFIG_FIELDS.find((entry) => entry.key === key);
  if (!field) {
    return null;
  }
  switch (field.kind) {
    case "number":
      return typeof value === "number" &&
        Number.isFinite(value) &&
        value >= field.min &&
        value <= field.max
        ? value
        : null;
    case "boolean":
      return typeof value === "boolean" ? value : null;
    case "list": {
      if (!Array.isArray(value) || value.length === 0 || value.length > 10) {
        return null;
      }
      const items = value.filter(
        (item): item is string => typeof item === "string" && item.length <= 80
      );
      if (items.length !== value.length) {
        return null;
      }
      return key === "models" && !items.every((item) => SLUG.test(item))
        ? null
        : items;
    }
    case "costs": {
      if (typeof value !== "object" || value === null) {
        return null;
      }
      const entries = Object.entries(value as Record<string, unknown>);
      const ok = entries.every(([, cost]) => {
        const { start, turn } = (cost ?? {}) as Record<string, unknown>;
        return [start, turn].every(
          (n) =>
            Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 50
        );
      });
      return ok ? value : null;
    }
    default:
      return null;
  }
}
