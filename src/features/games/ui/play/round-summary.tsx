import { Card } from "@/components/ui/card";
import type { CodeBreakerView } from "../../code-breaker/engine";
import type { CrazyEightsView } from "../../crazy-eights/engine";
import type { DotsBoxesView } from "../../dots-boxes/engine";
import type { FirstLastView } from "../../first-last/engine";
import type { HangmanView } from "../../hangman-duo/engine";
import type { HigherLowerView } from "../../higher-lower/engine";
import type { KnowMeView } from "../../know-me/engine";
import type { MemoryView } from "../../memory-match/engine";
import type { PickDeckView } from "../../pick-deck";
import type { SecretWordView } from "../../secret-word/engine";
import type { StorySparkView } from "../../story-spark/engine";
import type { WordChainView } from "../../word-chain/engine";
import type { SessionView } from "./types";

const WORD_CHAIN_END = {
  challenged: "a challenged word",
  passed: "a pass",
  long: "a chain too long to beat",
} as const;

export function summaryLines(
  view: SessionView,
  names: [string, string]
): string[] {
  const { board } = view;
  if (!board) {
    return [];
  }
  switch (view.gameId) {
    case "this-or-that": {
      const deck = board as PickDeckView<unknown>;
      return [`You agreed on ${deck.agreed} of ${deck.total}.`];
    }
    case "couple-trivia": {
      const deck = board as PickDeckView<unknown>;
      return [
        `${names[0]} ${deck.scores[0]} – ${deck.scores[1]} ${names[1]} (last round)`,
      ];
    }
    case "know-me": {
      const { scores } = board as KnowMeView;
      return scores
        ? [`Right guesses: ${names[0]} ${scores[0]} · ${names[1]} ${scores[1]}`]
        : [];
    }
    case "higher-lower": {
      const hl = board as HigherLowerView;
      return [
        `Numbers: yours ${hl.mySecret ?? "?"}, theirs ${hl.opponentSecret ?? "?"}`,
      ];
    }
    case "code-breaker": {
      const cb = board as CodeBreakerView;
      return [
        `Codes: yours ${cb.mySecret ?? "?"}, theirs ${cb.opponentSecret ?? "?"}`,
      ];
    }
    case "memory-match": {
      const memory = board as MemoryView;
      return [
        `Pairs: ${names[0]} ${memory.scores[0]} · ${names[1]} ${memory.scores[1]}`,
      ];
    }
    case "crazy-eights": {
      const ce = board as CrazyEightsView;
      return [`Cards left: you ${ce.hand.length}, them ${ce.opponentCount}`];
    }
    case "word-chain": {
      const wc = board as WordChainView;
      const reason = wc.endReason
        ? ` Ended by ${WORD_CHAIN_END[wc.endReason]}.`
        : "";
      return [`Chain of ${wc.chain.length} words.${reason}`];
    }
    case "story-spark": {
      const story = board as StorySparkView;
      const scenes = story.parts.filter((part) => part.kind === "story");
      return [
        scenes.at(-1)?.text.slice(0, 140) ?? "The story ended early.",
        ...(story.endNote ? [story.endNote] : []),
      ];
    }
    case "connect-four":
      return [];
    case "dots-boxes": {
      const db = board as DotsBoxesView;
      return [
        `Boxes: ${names[0]} ${db.scores[0]} · ${names[1]} ${db.scores[1]}`,
      ];
    }
    case "hangman-duo": {
      const hm = board as HangmanView;
      return [
        `Words: yours ${hm.mySecret ?? "?"}, theirs ${hm.mine.pattern.join("")}`,
      ];
    }
    case "secret-word": {
      const sw = board as SecretWordView;
      return [
        `Words: yours ${sw.mySecret ?? "?"}, theirs ${sw.opponentSecret ?? "?"}`,
      ];
    }
    case "first-last": {
      const fl = board as FirstLastView;
      const reason = fl.endReason
        ? ` Ended by ${WORD_CHAIN_END[fl.endReason]}.`
        : "";
      return [`Chain of ${fl.chain.length} words.${reason}`];
    }
    default:
      return [];
  }
}

/** A line or two about how the (last) round went. */
export function RoundSummary({
  view,
  names,
}: {
  view: SessionView;
  names: [string, string];
}) {
  const text = summaryLines(view, names);
  if (text.length === 0) {
    return null;
  }
  return (
    <Card className="p-3 text-center font-bold" shadow="sm" tone="white">
      {text.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </Card>
  );
}
