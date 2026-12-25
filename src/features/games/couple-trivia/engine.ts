import type { TriviaPackId } from "../content/trivia";
import { TRIVIA_PACK_IDS, TRIVIA_PACKS } from "../content/trivia";
import type { PickCard } from "../pick-deck";
import { createPickDeckEngine } from "../pick-deck";

export interface TriviaConfig {
  count: 5 | 10;
  pack: TriviaPackId;
}

const DECKS = Object.fromEntries(
  TRIVIA_PACK_IDS.map((id) => [
    id,
    TRIVIA_PACKS[id].questions.map(
      (question): PickCard => ({
        prompt: question.q,
        options: question.options,
        answer: question.answer,
      })
    ),
  ])
) as Record<TriviaPackId, PickCard[]>;

/** Couple Trivia: same questions for both; a point per right answer. */
export const coupleTrivia = createPickDeckEngine<TriviaConfig>({
  defaultConfig: { pack: "general", count: 10 },
  parseConfig(raw) {
    const { pack = "general", count = 10 } = (raw ?? {}) as Record<
      string,
      unknown
    >;
    if (
      !TRIVIA_PACK_IDS.includes(pack as TriviaPackId) ||
      (count !== 5 && count !== 10)
    ) {
      return null;
    }
    return { pack: pack as TriviaPackId, count };
  },
  deck: (config) => DECKS[config.pack],
  count: (config) => config.count,
  scoring: "correct",
});
