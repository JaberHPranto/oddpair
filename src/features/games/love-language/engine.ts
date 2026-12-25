import type { LoveLanguage } from "../content/love-languages";
import {
  LOVE_LANGUAGE_QUESTIONS,
  LOVE_LANGUAGES,
} from "../content/love-languages";
import type { GameEngine, MoveResult, Turn } from "../engine";
import { otherSeat } from "../engine";

/**
 * Love Language Quiz: cooperative. Both answer ten either/or questions in
 * private, then each guesses the other's top love language. The reveal
 * shows both profiles and whose guess was right.
 */

export type Profile = Record<LoveLanguage, number>;

export interface LoveLanguageState {
  answers: [number[] | null, number[] | null];
  guesses: [LoveLanguage | null, LoveLanguage | null];
  phase: "answer" | "guess" | "done";
}

export type LoveLanguageMove =
  | { type: "answers"; picks: number[] }
  | { type: "guess"; language: LoveLanguage };

export interface LoveLanguageView {
  /** Did each seat guess the other's top language? Shown at the end. */
  correct: [boolean, boolean] | null;
  done: [boolean, boolean];
  guesses: [LoveLanguage | null, LoveLanguage | null] | null;
  myGuess: LoveLanguage | null;
  myProfile: Profile | null;
  phase: LoveLanguageState["phase"];
  /** Both profiles, revealed at the end. */
  profiles: [Profile, Profile] | null;
  turn: Turn;
}

function fail(error: string): MoveResult<LoveLanguageState> {
  return { ok: false, error };
}

export function profileOf(picks: number[]): Profile {
  const profile = Object.fromEntries(
    LOVE_LANGUAGES.map((language) => [language, 0])
  ) as Profile;
  LOVE_LANGUAGE_QUESTIONS.forEach((question, index) => {
    const option = question.options[picks[index] === 1 ? 1 : 0];
    profile[option.language] += 1;
  });
  return profile;
}

/** Top languages (ties included). */
export function topOf(profile: Profile): LoveLanguage[] {
  const best = Math.max(...Object.values(profile));
  return LOVE_LANGUAGES.filter((language) => profile[language] === best);
}

export const loveLanguage: GameEngine<
  Record<string, never>,
  LoveLanguageState,
  LoveLanguageMove,
  LoveLanguageView
> = {
  defaultConfig: {},
  parseConfig: (raw) => (typeof raw === "object" && raw !== null ? {} : null),

  init: () => ({
    phase: "answer",
    answers: [null, null],
    guesses: [null, null],
  }),

  parseMove(raw) {
    const { type, picks, language } = (raw ?? {}) as Record<string, unknown>;
    if (
      type === "answers" &&
      Array.isArray(picks) &&
      picks.length === LOVE_LANGUAGE_QUESTIONS.length &&
      picks.every((pick) => pick === 0 || pick === 1)
    ) {
      return { type, picks: picks as number[] };
    }
    if (type === "guess" && LOVE_LANGUAGES.includes(language as LoveLanguage)) {
      return { type, language: language as LoveLanguage };
    }
    return null;
  },

  applyMove(state, move, seat) {
    if (move.type === "answers") {
      if (state.phase !== "answer") {
        return fail("Answers are in");
      }
      if (state.answers[seat] !== null) {
        return fail("You already answered");
      }
      const answers: LoveLanguageState["answers"] = [...state.answers];
      answers[seat] = move.picks;
      const ready = answers[0] !== null && answers[1] !== null;
      return {
        ok: true,
        state: { ...state, answers, phase: ready ? "guess" : "answer" },
      };
    }
    if (state.phase !== "guess") {
      return fail(state.phase === "done" ? "All done" : "Answer first");
    }
    if (state.guesses[seat] !== null) {
      return fail("You already guessed");
    }
    const guesses: LoveLanguageState["guesses"] = [...state.guesses];
    guesses[seat] = move.language;
    const ready = guesses[0] !== null && guesses[1] !== null;
    return {
      ok: true,
      state: { ...state, guesses, phase: ready ? "done" : "guess" },
    };
  },

  turn: (state) => (state.phase === "done" ? null : "both"),
  waitingOn(state) {
    if (state.phase === "answer") {
      return ([0, 1] as const).filter((seat) => state.answers[seat] === null);
    }
    if (state.phase === "guess") {
      return ([0, 1] as const).filter((seat) => state.guesses[seat] === null);
    }
    return [];
  },
  outcome: (state) => (state.phase === "done" ? { winner: null } : null),

  view(state, seat, reveal) {
    const showAll = reveal || state.phase === "done";
    const profiles =
      state.answers[0] && state.answers[1]
        ? ([profileOf(state.answers[0]), profileOf(state.answers[1])] as [
            Profile,
            Profile,
          ])
        : null;
    const mine = seat === null ? null : state.answers[seat];
    const correct =
      showAll && profiles
        ? (([0, 1] as const).map((s) => {
            const guess = state.guesses[s];
            return (
              guess !== null && topOf(profiles[otherSeat(s)]).includes(guess)
            );
          }) as [boolean, boolean])
        : null;
    return {
      phase: state.phase,
      turn: loveLanguage.turn(state),
      done:
        state.phase === "answer"
          ? [state.answers[0] !== null, state.answers[1] !== null]
          : [state.guesses[0] !== null, state.guesses[1] !== null],
      myProfile: mine ? profileOf(mine) : null,
      myGuess: seat === null ? null : state.guesses[seat],
      profiles: showAll ? profiles : null,
      guesses: showAll ? state.guesses : null,
      correct,
    };
  },
};
