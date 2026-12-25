import { Card } from "@/components/ui/card";
import type { BattleshipView } from "../../battleship/engine";
import { FLEET } from "../../battleship/engine";
import type { CodeBreakerView } from "../../code-breaker/engine";
import type { LoveLanguage } from "../../content/love-languages";
import { LOVE_LANGUAGE_INFO } from "../../content/love-languages";
import type { CrazyEightsView } from "../../crazy-eights/engine";
import type { DoodleView } from "../../doodle-guess/engine";
import type { DotsBoxesView } from "../../dots-boxes/engine";
import type { DrawTogetherView } from "../../draw-together/engine";
import type { FirstLastView } from "../../first-last/engine";
import type { HangmanView } from "../../hangman-duo/engine";
import type { HigherLowerView } from "../../higher-lower/engine";
import type { KnowMeView } from "../../know-me/engine";
import { ProfileBars } from "../../love-language/board";
import type { LoveLanguageView } from "../../love-language/engine";
import { topOf } from "../../love-language/engine";
import type { MemoryView } from "../../memory-match/engine";
import type { PickDeckView } from "../../pick-deck";
import type { SecretWordView } from "../../secret-word/engine";
import type { SlidingView } from "../../sliding-puzzle/engine";
import type { SpeedTapView } from "../../speed-tap/engine";
import type { StorySparkView } from "../../story-spark/engine";
import type { TruthDareView } from "../../truth-dare/engine";
import type { WordChainView } from "../../word-chain/engine";
import { DrawingCanvas } from "../drawing-canvas";
import type { SessionView } from "./types";

const languageNames = (languages: LoveLanguage[]) =>
  languages.map((language) => LOVE_LANGUAGE_INFO[language].name).join(" & ");

function bestTime(times: number[]) {
  const real = times.filter((ms) => ms > 0);
  return real.length > 0 ? `${Math.min(...real)} ms` : "no clean taps";
}

function loveLanguageLines(
  board: LoveLanguageView,
  names: [string, string]
): string[] {
  if (!board.profiles) {
    return [];
  }
  const { profiles, guesses, correct } = board;
  return ([0, 1] as const).flatMap((seat) => {
    const guess = guesses?.[seat];
    const verdict = correct?.[seat] ? "spot on!" : "not quite";
    return [
      `${names[seat]}: ${languageNames(topOf(profiles[seat]))}`,
      ...(guess
        ? [
            `${names[seat]} guessed ${LOVE_LANGUAGE_INFO[guess].name}, ${verdict}`,
          ]
        : []),
    ];
  });
}

const WORD_CHAIN_END = {
  challenged: "a challenged word",
  passed: "a pass",
  long: "a chain too long to beat",
} as const;

type Summary = (
  board: NonNullable<SessionView["board"]>,
  names: [string, string]
) => string[];

/** One or two lines about the (last) round, per game. */
const SUMMARIES: Partial<Record<SessionView["gameId"], Summary>> = {
  "this-or-that": (board) => {
    const deck = board as PickDeckView<unknown>;
    return [`You agreed on ${deck.agreed} of ${deck.total}.`];
  },
  "couple-trivia": (board, names) => {
    const deck = board as PickDeckView<unknown>;
    return [
      `${names[0]} ${deck.scores[0]} – ${deck.scores[1]} ${names[1]} (last round)`,
    ];
  },
  "know-me": (board, names) => {
    const { scores } = board as KnowMeView;
    return scores
      ? [`Right guesses: ${names[0]} ${scores[0]} · ${names[1]} ${scores[1]}`]
      : [];
  },
  "higher-lower": (board) => {
    const hl = board as HigherLowerView;
    return [
      `Numbers: yours ${hl.mySecret ?? "?"}, theirs ${hl.opponentSecret ?? "?"}`,
    ];
  },
  "code-breaker": (board) => {
    const cb = board as CodeBreakerView;
    return [
      `Codes: yours ${cb.mySecret ?? "?"}, theirs ${cb.opponentSecret ?? "?"}`,
    ];
  },
  "memory-match": (board, names) => {
    const memory = board as MemoryView;
    return [
      `Pairs: ${names[0]} ${memory.scores[0]} · ${names[1]} ${memory.scores[1]}`,
    ];
  },
  "crazy-eights": (board) => {
    const ce = board as CrazyEightsView;
    return [`Cards left: you ${ce.hand.length}, them ${ce.opponentCount}`];
  },
  "word-chain": (board) => {
    const wc = board as WordChainView;
    const reason = wc.endReason
      ? ` Ended by ${WORD_CHAIN_END[wc.endReason]}.`
      : "";
    return [`Chain of ${wc.chain.length} words.${reason}`];
  },
  "story-spark": (board) => {
    const story = board as StorySparkView;
    const scenes = story.parts.filter((part) => part.kind === "story");
    return [
      scenes.at(-1)?.text.slice(0, 140) ?? "The story ended early.",
      ...(story.endNote ? [story.endNote] : []),
    ];
  },
  "connect-four": () => [],
  "dots-boxes": (board, names) => {
    const db = board as DotsBoxesView;
    return [`Boxes: ${names[0]} ${db.scores[0]} · ${names[1]} ${db.scores[1]}`];
  },
  "hangman-duo": (board) => {
    const hm = board as HangmanView;
    return [
      `Words: yours ${hm.mySecret ?? "?"}, theirs ${hm.mine.pattern.join("")}`,
    ];
  },
  "secret-word": (board) => {
    const sw = board as SecretWordView;
    return [
      `Words: yours ${sw.mySecret ?? "?"}, theirs ${sw.opponentSecret ?? "?"}`,
    ];
  },
  "first-last": (board) => {
    const fl = board as FirstLastView;
    const reason = fl.endReason
      ? ` Ended by ${WORD_CHAIN_END[fl.endReason]}.`
      : "";
    return [`Chain of ${fl.chain.length} words.${reason}`];
  },
  battleship: (board) => {
    const bs = board as BattleshipView;
    const total = FLEET.reduce((sum, length) => sum + length, 0);
    const found = bs.myShots.filter((shot) => shot.hit).length;
    const lost = bs.theirShots.filter((shot) => shot.hit).length;
    return [`Hearts found: you ${found}/${total}, them ${lost}/${total}`];
  },
  "speed-tap": (board, names) => {
    const st = board as SpeedTapView;
    return [
      `Best taps: ${names[0]} ${bestTime(st.finished.map((row) => row[0]))} · ${names[1]} ${bestTime(st.finished.map((row) => row[1]))}`,
    ];
  },
  "truth-dare": (board) => {
    const td = board as TruthDareView;
    const skipped = td.history.filter((card) => card.skipped).length;
    return [
      `${td.history.length} cards played${skipped ? `, ${skipped} skipped` : ""}.`,
    ];
  },
  "love-language": (board, names) =>
    loveLanguageLines(board as LoveLanguageView, names),
  "doodle-guess": (board, names) => {
    const dg = board as DoodleView;
    const tries = dg.guesses.length;
    return [
      dg.guessed
        ? `${names[1 - dg.drawer]} got "${dg.word}" in ${tries} ${tries === 1 ? "try" : "tries"}!`
        : `The word was "${dg.word ?? "?"}".`,
    ];
  },
  "draw-together": (board) => [`"${(board as DrawTogetherView).prompt}"`],
  "sliding-puzzle": (board) => {
    const { mine, theirs } = board as SlidingView;
    const line = (solved: boolean, moves: number) =>
      solved ? `${moves} moves` : "didn't finish";
    return mine
      ? [
          `You: ${line(mine.solved, mine.moves)} · Them: ${line(theirs.solved, theirs.moves)}`,
        ]
      : [];
  },
};

export function summaryLines(
  view: SessionView,
  names: [string, string]
): string[] {
  const { board } = view;
  if (!board) {
    return [];
  }
  return SUMMARIES[view.gameId]?.(board, names) ?? [];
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
  const drawing =
    view.gameId === "doodle-guess" || view.gameId === "draw-together"
      ? (view.board as DoodleView | DrawTogetherView | null)?.strokes
      : null;
  const love =
    view.gameId === "love-language"
      ? (view.board as LoveLanguageView | null)?.profiles
      : null;
  return (
    <Card className="p-3 text-center font-bold" shadow="sm" tone="white">
      {text.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {drawing && drawing.length > 0 ? (
        <div className="mx-auto mt-3 w-full max-w-64">
          <DrawingCanvas
            color={0}
            editable={false}
            label="The finished drawing"
            strokes={drawing}
            width={0}
          />
        </div>
      ) : null}
      {love ? (
        <div className="mt-3 flex flex-col gap-3 text-left">
          {([0, 1] as const).map((seat) => (
            <div className="flex flex-col gap-1.5" key={seat}>
              <span className="text-xs font-extrabold tracking-[0.15em]">
                {names[seat].toUpperCase()}
              </span>
              <ProfileBars profile={love[seat]} />
            </div>
          ))}
        </div>
      ) : null}
    </Card>
  );
}
