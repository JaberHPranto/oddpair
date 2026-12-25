import type { GameEngine, MoveResult, Seat, Turn } from "../engine";
import { otherSeat } from "../engine";

/**
 * Code Breaker: each player picks a secret code, then they take turns
 * guessing the other's. Every guess marks each digit as a hit (right digit,
 * right place), near (in the code, elsewhere) or miss.
 *
 * Fairness: results are only checked once both players have made the same
 * number of guesses, so whoever goes second always gets their reply. Both
 * crack it in the same round = draw. Nobody cracks it in `maxGuesses` = draw.
 */

export interface CodeBreakerConfig {
  allowRepeats: boolean;
  digits: 3 | 4 | 5;
  maxGuesses: number;
}

export type Mark = "hit" | "near" | "miss";
export interface Guess {
  code: string;
  marks: Mark[];
}

export interface CodeBreakerState {
  config: CodeBreakerConfig;
  /** `guesses[seat]` are the guesses seat made. */
  guesses: [Guess[], Guess[]];
  phase: "secrets" | "guessing" | "done";
  /** `secrets[seat]` is the code that seat picked (the other seat guesses it). */
  secrets: [string | null, string | null];
  starter: Seat;
  turn: Seat;
  winner: Seat | null;
}

export type CodeBreakerMove =
  | { type: "secret"; code: string }
  | { type: "guess"; code: string };

export interface CodeBreakerView {
  config: CodeBreakerConfig;
  guesses: [Guess[], Guess[]];
  mySecret: string | null;
  /** Hidden until the round ends. */
  opponentSecret: string | null;
  phase: CodeBreakerState["phase"];
  secretsSet: [boolean, boolean];
  turn: Turn;
  winner: Seat | null;
}

const DIGITS = /^\d+$/u;

const codeBreakerDefaults: CodeBreakerConfig = {
  digits: 4,
  allowRepeats: false,
  maxGuesses: 10,
};

function isValidCode(code: string, config: CodeBreakerConfig): boolean {
  if (code.length !== config.digits || !DIGITS.test(code)) {
    return false;
  }
  return config.allowRepeats || new Set(code).size === code.length;
}

/** Marks a guess against a secret, digit by digit (repeats counted fairly). */
export function markGuess(secret: string, guess: string): Mark[] {
  const marks: Mark[] = Array.from({ length: guess.length }, () => "miss");
  const unmatched = new Map<string, number>();
  for (let index = 0; index < secret.length; index += 1) {
    const digit = secret.charAt(index);
    if (guess.charAt(index) === digit) {
      marks[index] = "hit";
    } else {
      unmatched.set(digit, (unmatched.get(digit) ?? 0) + 1);
    }
  }
  for (let index = 0; index < guess.length; index += 1) {
    const digit = guess.charAt(index);
    const left = unmatched.get(digit) ?? 0;
    if (marks[index] !== "hit" && left > 0) {
      marks[index] = "near";
      unmatched.set(digit, left - 1);
    }
  }
  return marks;
}

function cracked(guesses: Guess[]): boolean {
  return guesses.some((guess) => guess.marks.every((mark) => mark === "hit"));
}

function settle(state: CodeBreakerState): CodeBreakerState {
  const [mine, theirs] = state.guesses;
  if (mine.length !== theirs.length) {
    return state;
  }
  const cracks: [boolean, boolean] = [cracked(mine), cracked(theirs)];
  if (cracks[0] || cracks[1]) {
    let winner: Seat | null = null;
    if (cracks[0] !== cracks[1]) {
      winner = cracks[0] ? 0 : 1;
    }
    return { ...state, phase: "done", winner };
  }
  if (mine.length >= state.config.maxGuesses) {
    return { ...state, phase: "done", winner: null };
  }
  return state;
}

function fail(error: string): MoveResult<CodeBreakerState> {
  return { ok: false, error };
}

function setSecret(
  state: CodeBreakerState,
  code: string,
  seat: Seat
): MoveResult<CodeBreakerState> {
  if (state.phase !== "secrets") {
    return fail("Secrets are already set");
  }
  if (state.secrets[seat] !== null) {
    return fail("You already picked your code");
  }
  const secrets: CodeBreakerState["secrets"] = [...state.secrets];
  secrets[seat] = code;
  const ready = secrets[0] !== null && secrets[1] !== null;
  return {
    ok: true,
    state: { ...state, secrets, phase: ready ? "guessing" : "secrets" },
  };
}

function makeGuess(
  state: CodeBreakerState,
  code: string,
  seat: Seat
): MoveResult<CodeBreakerState> {
  if (state.phase !== "guessing") {
    return fail("Not guessing yet");
  }
  if (state.turn !== seat) {
    return fail("Not your turn");
  }
  const target = state.secrets[otherSeat(seat)];
  if (target === null) {
    return fail("Waiting for codes");
  }
  const guesses: CodeBreakerState["guesses"] = [
    [...state.guesses[0]],
    [...state.guesses[1]],
  ];
  guesses[seat].push({ code, marks: markGuess(target, code) });
  return {
    ok: true,
    state: settle({ ...state, guesses, turn: otherSeat(seat) }),
  };
}

export const codeBreaker: GameEngine<
  CodeBreakerConfig,
  CodeBreakerState,
  CodeBreakerMove,
  CodeBreakerView
> = {
  defaultConfig: codeBreakerDefaults,

  parseConfig(raw) {
    if (typeof raw !== "object" || raw === null) {
      return null;
    }
    const {
      digits = codeBreakerDefaults.digits,
      allowRepeats = codeBreakerDefaults.allowRepeats,
      maxGuesses,
    } = raw as Record<string, unknown>;
    if (digits !== 3 && digits !== 4 && digits !== 5) {
      return null;
    }
    if (typeof allowRepeats !== "boolean") {
      return null;
    }
    const max = maxGuesses ?? codeBreakerDefaults.maxGuesses;
    if (
      typeof max !== "number" ||
      !Number.isInteger(max) ||
      max < 3 ||
      max > 20
    ) {
      return null;
    }
    return { digits, allowRepeats, maxGuesses: max };
  },

  init(config, round) {
    const starter: Seat = round % 2 === 0 ? 0 : 1;
    return {
      config,
      phase: "secrets",
      secrets: [null, null],
      guesses: [[], []],
      starter,
      turn: starter,
      winner: null,
    };
  },

  parseMove(raw) {
    if (typeof raw !== "object" || raw === null) {
      return null;
    }
    const { type, code } = raw as Record<string, unknown>;
    if ((type !== "secret" && type !== "guess") || typeof code !== "string") {
      return null;
    }
    return { type, code };
  },

  applyMove(state, move, seat) {
    if (!isValidCode(move.code, state.config)) {
      return fail(
        state.config.allowRepeats
          ? `Use ${state.config.digits} digits`
          : `Use ${state.config.digits} different digits`
      );
    }
    return move.type === "secret"
      ? setSecret(state, move.code, seat)
      : makeGuess(state, move.code, seat);
  },

  turn(state) {
    if (state.phase === "secrets") {
      return "both";
    }
    return state.phase === "guessing" ? state.turn : null;
  },

  waitingOn(state) {
    if (state.phase !== "secrets") {
      return [];
    }
    return ([0, 1] as const).filter((seat) => state.secrets[seat] === null);
  },

  outcome(state) {
    return state.phase === "done" ? { winner: state.winner } : null;
  },

  view(state, seat, reveal) {
    const showAll = reveal || state.phase === "done";
    return {
      config: state.config,
      phase: state.phase,
      turn: codeBreaker.turn(state),
      mySecret: seat === null ? null : state.secrets[seat],
      opponentSecret:
        seat !== null && showAll ? state.secrets[otherSeat(seat)] : null,
      secretsSet: [state.secrets[0] !== null, state.secrets[1] !== null],
      guesses: state.guesses,
      winner: state.winner,
    };
  },
};
