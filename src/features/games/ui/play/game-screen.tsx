"use client";

import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import type { Route } from "next";
import Link from "next/link";
import { useCallback, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sticker } from "@/components/ui/sticker";
import { useHeartbeat } from "@/features/accounts/use-heartbeat";
import { useViewer } from "@/features/accounts/use-viewer";
import { ReactionPopper, ReactionTray } from "@/features/reactions/reactions";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { getGame } from "../../catalog";
import { BOARDS } from "../boards";
import { HandOver } from "./hand-over";
import { HostLobby } from "./host-lobby";
import { seatNames } from "./names";
import { Result } from "./result";
import { ScoreHeader } from "./score-header";
import type { SessionView } from "./types";

function moveError(error: unknown): string {
  if (error instanceof ConvexError) {
    const data = error.data as { message?: string };
    return data.message ?? "That move isn't allowed";
  }
  return "Couldn't send that. Check your connection.";
}

/** Which seat should act next on a shared phone. */
function nextSeat(view: SessionView): 0 | 1 {
  if (view.turn === 0 || view.turn === 1) {
    return view.turn;
  }
  return view.waitingOn[0] ?? 0;
}

function leaveLabel(together: boolean, confirming: boolean) {
  if (confirming) {
    return together
      ? "Tap again to end the game"
      : "Tap again to leave (counts as a loss)";
  }
  return together ? "End game" : "Leave game";
}

function Message({
  title,
  sticker,
}: {
  title: string;
  sticker: "mood-meh" | "duo-oops";
}) {
  return (
    <Card
      className="mt-10 flex flex-col items-center gap-4 p-6 text-center"
      tone="paper"
    >
      <Sticker name={sticker} size={150} />
      <h1 className="font-display text-[26px] leading-none">{title}</h1>
      <Link
        className="font-heading font-bold underline"
        href={"/play" as Route}
      >
        Back home
      </Link>
    </Card>
  );
}

function RematchInvite({ view }: { view: SessionView }) {
  const respond = useMutation(api.sessions.respondToRematch);
  const accept = useCallback(
    () => respond({ sessionId: view.id as Id<"sessions">, accept: true }),
    [respond, view.id]
  );
  const iDecide = view.awaitingSeat === view.mySeat;
  return (
    <Card
      className="mt-6 flex flex-col items-center gap-3 p-6 text-center"
      tone="sky"
    >
      <Sticker name="duo-faceoff" size={150} />
      <h1 className="font-display text-[26px] leading-none">
        {iDecide ? "Rematch?" : "Waiting for them to accept…"}
      </h1>
      {iDecide ? (
        <Button block onClick={accept} raised size="lg" tone="coral">
          Let's go
        </Button>
      ) : null}
    </Card>
  );
}

function Playing({
  view,
  names,
}: {
  view: SessionView;
  names: [string, string];
}) {
  const send = useMutation(api.sessions.move);
  const forfeit = useMutation(api.sessions.forfeit);
  const Board = BOARDS[view.gameId];
  const together = view.mode === "together";
  const seat = together ? nextSeat(view) : (view.mySeat ?? 0);

  const onMove = useCallback(
    async (payload: unknown) => {
      try {
        await send({
          sessionId: view.id as Id<"sessions">,
          payload,
          seat: together ? seat : undefined,
        });
        return null;
      } catch (error) {
        return moveError(error);
      }
    },
    [seat, send, together, view.id]
  );
  const [confirming, setConfirming] = useState(false);
  const leave = useCallback(() => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    forfeit({ sessionId: view.id as Id<"sessions"> }).catch(() => undefined);
  }, [confirming, forfeit, view.id]);

  return (
    <div className="flex flex-col gap-4">
      {view.round > 0 && view.rounds.length > 0 ? (
        <p className="text-ink-soft text-center text-sm font-bold">
          Round {view.round + 1} · last round:{" "}
          {view.rounds.at(-1)?.winner === null
            ? "draw"
            : names[view.rounds.at(-1)?.winner ?? 0]}
        </p>
      ) : null}
      {Board ? (
        <Board names={names} onMove={onMove} seat={seat} view={view} />
      ) : null}
      <button
        className="text-ink-muted mt-4 text-sm font-bold underline"
        onClick={leave}
        type="button"
      >
        {leaveLabel(together, confirming)}
      </button>
    </div>
  );
}

function Live({ sessionId }: { sessionId: Id<"sessions"> }) {
  const [asSeat, setAsSeat] = useState<0 | 1 | undefined>(undefined);
  const view = useQuery(api.sessions.view, { sessionId, asSeat });
  const viewer = useViewer();
  useHeartbeat(sessionId);

  if (view === undefined) {
    return <p className="mt-10 text-center font-bold">Loading game…</p>;
  }
  const names = seatNames(view);
  const isGuest = viewer.status === "guest";

  if (view.status === "cancelled") {
    return <Message sticker="mood-meh" title="This game was called off" />;
  }
  if (view.status === "waiting") {
    if (view.awaitingSeat !== null) {
      return <RematchInvite view={view} />;
    }
    return view.isHost ? (
      <HostLobby view={view} />
    ) : (
      <RematchInvite view={view} />
    );
  }

  const together = view.mode === "together";
  const due = nextSeat(view);
  const secretive = getGame(view.gameId).hiddenInfo !== false;
  const handOver =
    together && secretive && view.status === "playing" && asSeat !== due;

  const social = !together && view.players[1] !== null;

  return (
    <div className="flex flex-col gap-4">
      {social ? (
        <ReactionPopper mySeat={view.mySeat} sessionId={sessionId} />
      ) : null}
      {social ? <ReactionTray sessionId={sessionId} /> : null}
      <ScoreHeader names={names} view={view} />
      {view.status === "finished" ? (
        <Result isGuest={isGuest} names={names} view={view} />
      ) : null}
      {view.status === "playing" && handOver ? (
        <HandOver name={names[due]} onReady={setAsSeat} seat={due} />
      ) : null}
      {view.status === "playing" && !handOver ? (
        <Playing names={names} view={view} />
      ) : null}
    </div>
  );
}

/** One screen for a session: lobby → board → result. */
export function GameScreen({ sessionId }: { sessionId: string }) {
  if (!hasBackend) {
    return (
      <Message
        sticker="duo-oops"
        title="Games need the backend to be configured"
      />
    );
  }
  return <Live sessionId={sessionId as Id<"sessions">} />;
}
