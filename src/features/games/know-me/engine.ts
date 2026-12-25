import type { KnowMePackId, KnowMeQuestion } from "../content/know-me";
import { KNOW_ME_PACKS } from "../content/know-me";
import type { GameEngine, MoveResult, Seat } from "../engine";
import { otherSeat } from "../engine";

/**
 * How Well Do You Know Me: both answer the same questions about themselves,
 * then both guess what the other said. A point per right guess; most points
 * wins. Answers stay hidden until both have guessed.
 */

export interface KnowMeConfig {
  count: 5 | 8;
  pack: KnowMePackId;
}

export interface KnowMeState {
  answers: [number[] | null, number[] | null];
  config: KnowMeConfig;
  guesses: [number[] | null, number[] | null];
  phase: "answer" | "guess" | "done";
  questions: number[];
}

export interface KnowMeMove {
  picks: number[];
  type: "answers" | "guesses";
}

export interface KnowMeView {
  config: KnowMeConfig;
  myAnswers: number[] | null;
  myGuesses: number[] | null;
  phase: KnowMeState["phase"];
  questions: KnowMeQuestion[];
  scores: [number, number] | null;
  submitted: [boolean, boolean];
  /** Only after the round: what the other really answered, and their guesses. */
  theirAnswers: number[] | null;
  theirGuesses: number[] | null;
}

function score(guesses: number[] | null, answers: number[] | null) {
  if (!(guesses && answers)) {
    return 0;
  }
  return guesses.filter((guess, index) => guess === answers[index]).length;
}

/** Built-in questions plus admin ones the server put in `config.extra`. */
function poolFor(config: KnowMeConfig): readonly KnowMeQuestion[] {
  const { extra } = config as { extra?: unknown };
  const added = Array.isArray(extra)
    ? extra.filter(
        (question): question is KnowMeQuestion =>
          typeof question?.q === "string" &&
          Array.isArray(question.options) &&
          question.options.length === 4
      )
    : [];
  return [...KNOW_ME_PACKS[config.pack].questions, ...added];
}

function questionsFor(state: KnowMeState): KnowMeQuestion[] {
  const pool = poolFor(state.config);
  return state.questions.map((index) => pool[index] as KnowMeQuestion);
}

export const knowMe: GameEngine<
  KnowMeConfig,
  KnowMeState,
  KnowMeMove,
  KnowMeView
> = {
  defaultConfig: { pack: "classic", count: 5 },

  parseConfig(raw) {
    const { pack = "classic", count = 5 } = (raw ?? {}) as Record<
      string,
      unknown
    >;
    if (
      !(pack === "classic" || pack === "couple") ||
      (count !== 5 && count !== 8)
    ) {
      return null;
    }
    return { pack, count };
  },

  init(config, _round, rng) {
    const pool = poolFor(config);
    const questions = rng
      .shuffle(pool.map((_, index) => index))
      .slice(0, Math.min(config.count, pool.length));
    return {
      config,
      questions,
      phase: "answer",
      answers: [null, null],
      guesses: [null, null],
    };
  },

  parseMove(raw) {
    const { type, picks } = (raw ?? {}) as Record<string, unknown>;
    if ((type !== "answers" && type !== "guesses") || !Array.isArray(picks)) {
      return null;
    }
    return picks.every((pick) => Number.isInteger(pick))
      ? { type, picks: picks as number[] }
      : null;
  },

  applyMove(state, move, seat): MoveResult<KnowMeState> {
    const expected = state.phase === "answer" ? "answers" : "guesses";
    if (state.phase === "done" || move.type !== expected) {
      return { ok: false, error: "Not that step right now" };
    }
    const valid =
      move.picks.length === state.questions.length &&
      move.picks.every((pick) => pick >= 0 && pick < 4);
    if (!valid) {
      return { ok: false, error: "Answer every question" };
    }
    const key = move.type;
    if (state[key][seat] !== null) {
      return { ok: false, error: "You already sent yours" };
    }
    const list: KnowMeState["answers"] = [...state[key]];
    list[seat] = move.picks;
    const next = { ...state, [key]: list };
    if (list[0] && list[1]) {
      next.phase = state.phase === "answer" ? "guess" : "done";
    }
    return { ok: true, state: next };
  },

  turn(state) {
    return state.phase === "done" ? null : "both";
  },

  waitingOn(state) {
    if (state.phase === "done") {
      return [];
    }
    const list = state.phase === "answer" ? state.answers : state.guesses;
    return ([0, 1] as const).filter((seat) => list[seat] === null);
  },

  outcome(state) {
    if (state.phase !== "done") {
      return null;
    }
    const a = score(state.guesses[0], state.answers[1]);
    const b = score(state.guesses[1], state.answers[0]);
    let winner: Seat | null = null;
    if (a !== b) {
      winner = a > b ? 0 : 1;
    }
    return { winner };
  },

  view(state, seat, reveal) {
    const show = reveal || state.phase === "done";
    const other = seat === null ? null : otherSeat(seat);
    const list = state.phase === "answer" ? state.answers : state.guesses;
    return {
      config: state.config,
      phase: state.phase,
      questions: questionsFor(state),
      submitted: [list[0] !== null, list[1] !== null],
      myAnswers: seat === null ? null : state.answers[seat],
      myGuesses: seat === null ? null : state.guesses[seat],
      theirAnswers: show && other !== null ? state.answers[other] : null,
      theirGuesses: show && other !== null ? state.guesses[other] : null,
      scores: show
        ? [
            score(state.guesses[0], state.answers[1]),
            score(state.guesses[1], state.answers[0]),
          ]
        : null,
    };
  },
};
