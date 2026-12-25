"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sticker } from "@/components/ui/sticker";
import { playSound } from "@/lib/feedback/sound";
import type { GameId } from "../catalog";
import { getGame } from "../catalog";
import type { Seat } from "../engine";
import { getEngine } from "../registry";
import { stepRng } from "../rng";
import { BOARDS } from "./boards";
import { HandOver } from "./play/hand-over";
import type { SessionView } from "./play/types";

const NAMES: [string, string] = ["Player 1", "Player 2"];

type Engine = ReturnType<typeof getEngine>;

/** Where the round stands: result, whose turn, who still owes a move. */
function progress(engine: Engine, state: unknown) {
  if (!(engine && state)) {
    return { outcome: null, turn: null, waiting: [] as Seat[], due: 0 as Seat };
  }
  const turn = engine.turn(state);
  const waiting: Seat[] = engine.waitingOn(state);
  const due: Seat = turn === 0 || turn === 1 ? turn : (waiting[0] ?? 0);
  return { outcome: engine.outcome(state), turn, waiting, due };
}

/** Validates and applies a move with the local engine. */
function applyLocal(
  engine: Engine,
  state: unknown,
  payload: unknown,
  seat: Seat,
  rng: ReturnType<typeof stepRng>
) {
  if (!(engine && state)) {
    return { ok: false as const, error: "Game not available" };
  }
  const parsed = engine.parseMove(payload);
  if (!parsed) {
    return { ok: false as const, error: "That move isn't valid" };
  }
  return engine.applyMove(state, parsed, seat, rng);
}

function newSeed() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * One-phone game that runs entirely in the browser with the shared engine.
 * Works offline; nothing is saved (one-phone games never count for ranks).
 */
export function LocalGame({ gameId }: { gameId: GameId }) {
  const engine = getEngine(gameId);
  const game = getGame(gameId);
  const [seed, setSeed] = useState("");
  const [round, setRound] = useState(0);
  // biome-ignore lint/suspicious/noExplicitAny: engine state is opaque to the shell
  const [state, setState] = useState<any>(null);

  // Seeded after mount: randomness can't run while the page is prerendered.
  useEffect(() => {
    const first = newSeed();
    setSeed(first);
    setState(
      engine?.init(engine.defaultConfig, 0, stepRng(first, 0, 0)) ?? null
    );
  }, [engine]);
  const [step, setStep] = useState(0);
  const [asSeat, setAsSeat] = useState<Seat | null>(null);

  const { outcome, turn, waiting, due } = progress(engine, state);
  const secretive = game.hiddenInfo !== false;
  const seat: Seat = secretive ? (asSeat ?? due) : due;

  const onReady = useCallback((next: Seat) => {
    playSound("tap");
    setAsSeat(next);
  }, []);

  const onMove = useCallback(
    (payload: unknown) => {
      const result = applyLocal(
        engine,
        state,
        payload,
        seat,
        stepRng(seed, round, step + 1)
      );
      if (result.ok) {
        setState(result.state);
        setStep((current) => current + 1);
      }
      return Promise.resolve(result.ok ? null : result.error);
    },
    [engine, round, seat, seed, state, step]
  );

  const again = useCallback(() => {
    const nextSeed = newSeed();
    const nextRound = round + 1;
    setSeed(nextSeed);
    setRound(nextRound);
    setStep(0);
    setAsSeat(null);
    setState(
      engine?.init(
        engine.defaultConfig,
        nextRound,
        stepRng(nextSeed, nextRound, 0)
      )
    );
  }, [engine, round]);

  const view = useMemo(
    () =>
      ({
        id: "local",
        gameId,
        mode: "together",
        mySeat: seat,
        board:
          engine && state ? engine.view(state, seat, Boolean(outcome)) : null,
        turn,
        waitingOn: waiting,
      }) as unknown as SessionView,
    [engine, gameId, outcome, seat, state, turn, waiting]
  );

  if (!engine) {
    return <p className="font-bold">This game can't run offline.</p>;
  }
  if (!state) {
    return <p className="font-bold">Shuffling…</p>;
  }
  const Board = BOARDS[gameId];
  let winnerText = "It's a draw!";
  if (outcome && outcome.winner !== null) {
    winnerText = `${NAMES[outcome.winner]} wins!`;
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <Link
          className="font-heading -ml-2 flex size-11 items-center justify-center text-xl font-extrabold"
          href="/offline"
        >
          ←
        </Link>
        <h1 className="font-heading text-base font-extrabold">{game.name}</h1>
        <span className="text-xs font-extrabold tracking-[0.15em]">
          1 PHONE
        </span>
      </header>
      {outcome ? (
        <Card
          className="flex flex-col items-center gap-3 p-5 text-center"
          tone="sun"
        >
          <Sticker
            name={outcome.winner === null ? "mood-shocked" : "duo-celebrate"}
            size={150}
          />
          <h1 className="font-display text-[30px] leading-none">
            {game.competitive ? winnerText : "That's a wrap!"}
          </h1>
          <Button block onClick={again} raised tone="coral">
            Play again
          </Button>
        </Card>
      ) : null}
      {!outcome && secretive && asSeat !== due ? (
        <HandOver name={NAMES[due]} onReady={onReady} seat={due} />
      ) : null}
      {!outcome && (!secretive || asSeat === due) && Board ? (
        <Board names={NAMES} onMove={onMove} seat={seat} view={view} />
      ) : null}
    </div>
  );
}
