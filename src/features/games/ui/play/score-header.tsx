"use client";

import { useQuery } from "convex/react";
import type { Route } from "next";
import Link from "next/link";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import { cn } from "@/lib/cn";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { getGame } from "../../catalog";
import type { SessionView } from "./types";

function Side({
  view,
  seat,
  name,
  align,
  status,
}: {
  view: SessionView;
  seat: 0 | 1;
  name: string;
  align: "left" | "right";
  status: string | null;
}) {
  const player = view.players[seat] ?? view.players[0];
  const active = view.turn === seat;
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 items-center gap-2",
        align === "right" && "flex-row-reverse text-right"
      )}
    >
      {player?.avatarCharacter ? (
        <CharacterAvatar
          className={cn(active && "ring-sun ring-4")}
          id={player.avatarCharacter}
          look={player.look}
          size={40}
        />
      ) : null}
      <span className="flex min-w-0 flex-col">
        <span className="font-heading truncate text-sm font-extrabold">
          {name}
        </span>
        {status ? (
          <span className="text-ink-muted text-[11px] font-bold">{status}</span>
        ) : null}
      </span>
    </div>
  );
}

/** Live session score: both players, round wins, best-of, opponent presence. */
export function ScoreHeader({
  view,
  names,
}: {
  view: SessionView;
  names: [string, string];
}) {
  const presence = useQuery(
    api.duos.opponentPresence,
    view.mode === "together" ? "skip" : { sessionId: view.id as Id<"sessions"> }
  );
  const game = getGame(view.gameId);
  const opponentSeat = view.mySeat === 0 ? 1 : 0;
  let opponentStatus: string | null = null;
  if (presence?.typing) {
    opponentStatus = "typing…";
  } else if (presence) {
    opponentStatus = presence.inGame ? "here" : "away";
  }
  const statusFor = (seat: 0 | 1) =>
    view.mode !== "together" && seat === opponentSeat ? opponentStatus : null;

  return (
    <header className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Link
          aria-label="Home"
          className="font-heading -ml-2 flex size-11 items-center justify-center text-xl font-extrabold"
          href={"/play" as Route}
        >
          ←
        </Link>
        <h1 className="font-heading text-base font-extrabold">{game.name}</h1>
        <span className="text-xs font-extrabold tracking-[0.15em]">
          {view.mode === "live" ? "LIVE" : null}
          {view.mode === "async" ? "TURNS" : null}
          {view.mode === "together" ? "1 PHONE" : null}
        </span>
      </div>
      <div className="border-ink flex items-center gap-2 rounded-[20px] border-3 bg-white p-2">
        <Side
          align="left"
          name={names[0]}
          seat={0}
          status={statusFor(0)}
          view={view}
        />
        <div className="flex flex-col items-center">
          <span className="font-display text-2xl leading-none">
            <span aria-hidden="true">
              {view.roundWins[0]}:{view.roundWins[1]}
            </span>
            <span className="sr-only">
              Score {view.roundWins[0]} to {view.roundWins[1]}
            </span>
          </span>
          <span className="text-ink-muted text-[10px] font-extrabold">
            {view.bestOf === 1 ? "1 ROUND" : `BEST OF ${view.bestOf}`}
          </span>
        </div>
        <Side
          align="right"
          name={names[1]}
          seat={1}
          status={statusFor(1)}
          view={view}
        />
      </div>
      {view.series.games > 1 ? (
        <p className="text-ink-soft text-center text-xs font-bold">
          Series: {view.series.wins[0]} – {view.series.wins[1]}
          {view.series.draws > 0 ? ` · ${view.series.draws} drawn` : ""}
        </p>
      ) : null}
    </header>
  );
}
