"use client";

import { useMutation, useQuery } from "convex/react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/chip";
import { Starburst } from "@/components/ui/starburst";
import { Sticker } from "@/components/ui/sticker";
import { UpgradeButton } from "@/features/accounts/upgrade-button";
import { playSound } from "@/lib/feedback/sound";
import { absoluteUrl } from "@/lib/site-url";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { RoundSummary, summaryLines } from "./round-summary";
import type { SessionView } from "./types";

function headline(view: SessionView, names: [string, string]) {
  if (view.winner === null) {
    return {
      title: "It's a draw!",
      sticker: "mood-shocked" as const,
      win: false,
    };
  }
  if (view.mode !== "together" && view.mySeat !== null) {
    const won = view.winner === view.mySeat;
    return won
      ? { title: "You won!", sticker: "duo-celebrate" as const, win: true }
      : {
          title: `${names[view.winner].replace(" (you)", "")} won`,
          sticker: "mood-cry" as const,
          win: false,
        };
  }
  return {
    title: `${names[view.winner]} wins!`,
    sticker: "duo-celebrate" as const,
    win: true,
  };
}

function RematchArea({ view }: { view: SessionView }) {
  const router = useRouter();
  const rematch = useMutation(api.sessions.rematch);
  const respond = useMutation(api.sessions.respondToRematch);
  const [pending, setPending] = useState(false);
  const offer = view.rematch;

  useEffect(() => {
    if (offer?.status === "playing") {
      router.push(`/game/${offer.id}` as Route);
    }
  }, [offer, router]);

  const request = useCallback(async () => {
    setPending(true);
    try {
      const { sessionId } = await rematch({
        sessionId: view.id as Id<"sessions">,
      });
      if (view.mode === "together") {
        router.push(`/game/${sessionId}` as Route);
      }
    } finally {
      setPending(false);
    }
  }, [rematch, router, view.id, view.mode]);

  const accept = useCallback(async () => {
    if (offer) {
      await respond({ sessionId: offer.id as Id<"sessions">, accept: true });
    }
  }, [offer, respond]);
  const decline = useCallback(async () => {
    if (offer) {
      await respond({ sessionId: offer.id as Id<"sessions">, accept: false });
    }
  }, [offer, respond]);

  if (offer?.status === "waiting" && offer.awaitingSeat === view.mySeat) {
    return (
      <Card className="flex flex-col gap-2 p-4" tone="sky">
        <span className="font-heading text-lg font-extrabold">Rematch?</span>
        <div className="flex gap-2">
          <Button className="flex-1" onClick={decline} tone="paper">
            Not now
          </Button>
          <Button className="flex-[2]" onClick={accept} raised tone="coral">
            Let's go
          </Button>
        </div>
      </Card>
    );
  }
  if (offer?.status === "waiting") {
    return (
      <Button block disabled size="lg" tone="paper">
        Waiting for them to accept…
      </Button>
    );
  }
  if (offer?.status === "cancelled") {
    return <p className="text-center font-bold">Rematch declined.</p>;
  }
  return (
    <Button
      block
      disabled={pending}
      onClick={request}
      raised
      size="lg"
      tone="coral"
    >
      Play again
    </Button>
  );
}

function SaveMoment({
  view,
  names,
}: {
  view: SessionView;
  names: [string, string];
}) {
  const saved = useQuery(api.highlights.forSession, {
    sessionId: view.id as Id<"sessions">,
  });
  const save = useMutation(api.highlights.save);
  const [pending, setPending] = useState(false);
  const onClick = useCallback(async () => {
    setPending(true);
    try {
      await save({
        sessionId: view.id as Id<"sessions">,
        lines: summaryLines(view, names),
      });
      playSound("correct");
    } finally {
      setPending(false);
    }
  }, [names, save, view]);
  if (saved) {
    return <p className="text-center font-bold">⭐ Saved to highlights</p>;
  }
  return (
    <Button
      block
      disabled={pending || saved === undefined}
      onClick={onClick}
      tone="paper"
    >
      ⭐ Save this moment
    </Button>
  );
}

function ShareResult({
  view,
  names,
}: {
  view: SessionView;
  names: [string, string];
}) {
  const sessionId = view.id as Id<"sessions">;
  const shared = useQuery(api.shares.forSession, { sessionId });
  const create = useMutation(api.shares.create);
  const remove = useMutation(api.shares.remove);
  const [note, setNote] = useState<string | null>(null);
  const share = useCallback(async () => {
    const publicId =
      shared?.publicId ??
      (await create({ sessionId, lines: summaryLines(view, names) }));
    const url = absoluteUrl(`/s/${publicId}`);
    if (navigator.share) {
      await navigator.share({ title: "OddPair", url }).catch(() => undefined);
    } else {
      await navigator.clipboard.writeText(url).catch(() => undefined);
      setNote("Link copied!");
    }
  }, [create, names, sessionId, shared?.publicId, view]);
  const stop = useCallback(async () => {
    await remove({ sessionId });
    setNote("Not shared anymore");
  }, [remove, sessionId]);
  return (
    <div className="flex flex-col items-center gap-1">
      <Button
        block
        disabled={shared === undefined}
        onClick={share}
        tone="paper"
      >
        {shared ? "Share the link again" : "Share result"}
      </Button>
      {shared ? (
        <button
          className="text-xs font-bold underline"
          onClick={stop}
          type="button"
        >
          Stop sharing (removes the public page)
        </button>
      ) : null}
      {note ? <span className="text-sm font-bold">{note}</span> : null}
    </div>
  );
}

/** Sessions whose result sound already played (survives re-renders). */
const cheered = new Set<string>();

/** Winner, round breakdown, series score, rematch. */
export function Result({
  view,
  names,
  isGuest,
}: {
  view: SessionView;
  names: [string, string];
  isGuest: boolean;
}) {
  const { title, sticker, win } = headline(view, names);
  useEffect(() => {
    if (!cheered.has(view.id)) {
      cheered.add(view.id);
      playSound(win ? "win" : "lose");
    }
  }, [view.id, win]);

  return (
    <div className="flex flex-col gap-4">
      <Card
        className="relative flex flex-col items-center gap-2 p-5 text-center"
        shadow="lg"
        tone={win ? "sun" : "paper"}
      >
        <Sticker name={sticker} size={170} />
        <h1 className="font-display text-[34px] leading-none">{title}</h1>
        {view.endReason === "forfeit" ? (
          <p className="font-bold">Someone left the game early.</p>
        ) : null}
        {view.endReason === "timeout" ? (
          <p className="font-bold">Time ran out on a turn.</p>
        ) : null}
        {win ? (
          <Starburst
            className="absolute -top-6 -right-2 rotate-12"
            lines={["GG!"]}
            tone="coral"
          />
        ) : null}
      </Card>

      <RoundSummary names={names} view={view} />

      {view.rounds.length > 1 ? (
        <section aria-label="Rounds" className="flex flex-col gap-2">
          <h2 className="text-xs font-extrabold tracking-[0.15em]">ROUNDS</h2>
          <div className="flex flex-wrap gap-2">
            {view.rounds.map((round, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: rounds are fixed history
              <Pill key={index} tone={round.winner === null ? "paper" : "mint"}>
                R{index + 1}:{" "}
                {round.winner === null ? "draw" : names[round.winner]}
              </Pill>
            ))}
          </div>
        </section>
      ) : null}

      {view.series.games > 1 ? (
        <p className="font-heading text-center font-extrabold">
          Series {view.series.wins[0]} – {view.series.wins[1]}
        </p>
      ) : null}

      {isGuest ? null : <SaveMoment names={names} view={view} />}
      <ShareResult names={names} view={view} />
      <RematchArea view={view} />
      {isGuest ? <UpgradeButton /> : null}
      <Link
        className="font-heading text-center font-bold underline"
        href={"/play" as Route}
      >
        {isGuest ? "Done" : "Back home"}
      </Link>
    </div>
  );
}
