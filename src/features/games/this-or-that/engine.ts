import { THIS_OR_THAT } from "../content/this-or-that";
import type { PickCard } from "../pick-deck";
import { createPickDeckEngine } from "../pick-deck";

export interface ThisOrThatConfig {
  count: 5 | 10 | 15;
}

const DECK: PickCard[] = THIS_OR_THAT.map(([left, right]) => ({
  prompt: "Which one?",
  options: [left, right],
}));

/** This or That: both pick, then see how often you agree. No winner. */
export const thisOrThat = createPickDeckEngine<ThisOrThatConfig>({
  defaultConfig: { count: 10 },
  parseConfig(raw) {
    const count = (raw as { count?: unknown } | null)?.count ?? 10;
    return count === 5 || count === 10 || count === 15 ? { count } : null;
  },
  deck: () => DECK,
  count: (config) => config.count,
  scoring: "agree",
});
