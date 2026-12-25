"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/chip";
import { Starburst } from "@/components/ui/starburst";
import { Sticker } from "@/components/ui/sticker";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { OnThisDay } from "../duo/on-this-day";
import { getGame, MODE_LABELS } from "../games/catalog";
import { GameGlyph } from "../games/ui/game-glyph";
import { AnnouncementCard } from "./announcement-card";

type Challenge = FunctionReturnType<typeof api.invites.myChallenges>[number];
type ActiveGame = FunctionReturnType<typeof api.sessions.active>[number];

function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const router = useRouter();
  const join = useMutation(api.invites.join);
  const decline = useMutation(api.invites.decline);
  const [pending, setPending] = useState(false);
  const accept = useCallback(async () => {
    setPending(true);
    try {
      const { sessionId } = await join({ code: challenge.code });
      router.push(`/game/${sessionId}` as Route);
    } catch {
      setPending(false);
    }
  }, [challenge.code, join, router]);
  const reject = useCallback(
    () =>
      decline({ inviteId: challenge.id as Id<"invites"> }).catch(
        () => undefined
      ),
    [challenge.id, decline]
  );
  if (!challenge.gameId) {
    return null;
  }
  const game = getGame(challenge.gameId);
  return (
    <Card className="relative flex flex-col gap-3 p-4" shadow="lg" tone="sky">
      <div className="flex items-center gap-3">
        {challenge.from?.avatarCharacter ? (
          <CharacterAvatar
            id={challenge.from.avatarCharacter}
            look={challenge.from.look}
            size={48}
          />
        ) : null}
        <div className="flex flex-col">
          <span className="text-[11px] font-extrabold tracking-[0.15em]">
            CHALLENGE
          </span>
          <span className="font-heading text-lg leading-tight font-extrabold">
            @{challenge.from?.displayName} · {game.name}
          </span>
          <span className="text-sm font-semibold">
            {challenge.mode ? MODE_LABELS[challenge.mode].title : null}
            {challenge.bestOf > 1 ? ` · best of ${challenge.bestOf}` : null}
          </span>
        </div>
      </div>
      <div className="flex gap-2">
        <Button className="flex-1" onClick={reject} tone="paper">
          Decline
        </Button>
        <Button
          className="flex-[2]"
          disabled={pending}
          onClick={accept}
          raised
          tone="coral"
        >
          Accept
        </Button>
      </div>
      <Starburst
        className="absolute -top-6 right-4 rotate-12"
        lines={["NEW!"]}
        tone="sun"
      />
    </Card>
  );
}

function statusText(game: ActiveGame) {
  if (game.status === "waiting") {
    return "Waiting for a player";
  }
  return game.myTurn ? "Your turn" : "Their turn";
}

function ActiveRow({ game }: { game: ActiveGame }) {
  const meta = getGame(game.gameId);
  return (
    <Link
      className="border-ink shadow-hard-sm flex items-center gap-3 rounded-[20px] border-3 bg-white p-2.5"
      href={`/game/${game.id}` as Route}
    >
      <GameGlyph game={meta} size={48} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-heading truncate font-extrabold">
          {meta.name}
        </span>
        <span className="text-ink-soft truncate text-sm font-semibold">
          {game.opponent
            ? `vs ${game.opponent.kind === "guest" ? "" : "@"}${game.opponent.displayName}`
            : MODE_LABELS[game.mode].title}
          {game.status === "playing"
            ? ` · ${game.roundWins[game.mySeat]}:${game.roundWins[game.mySeat === 0 ? 1 : 0]}`
            : ""}
        </span>
      </span>
      <Pill tone={game.myTurn && game.status === "playing" ? "sun" : "paper"}>
        {statusText(game)}
      </Pill>
    </Link>
  );
}

/** Home: incoming challenges and games in progress, or a nudge to start one. */
function DailyCard() {
  const duos = useQuery(api.daily.overview) ?? [];
  const waiting = duos.filter((duo) => !duo.answered);
  if (duos.length === 0) {
    return null;
  }
  const unlocked = duos.filter(
    (duo) => duo.answered && duo.partnerAnswered
  ).length;
  return (
    <Link
      className="border-ink bg-sun shadow-hard-sm flex items-center gap-3 rounded-[20px] border-3 p-3"
      href={"/daily" as Route}
    >
      <Sticker decorative name="duo-cozy" size={56} />
      <span className="flex flex-1 flex-col">
        <span className="font-heading font-extrabold">Daily question</span>
        <span className="text-sm font-semibold">
          {waiting.length > 0
            ? `${waiting.length} waiting for your answer`
            : `${unlocked} unlocked today`}
        </span>
      </span>
      <span aria-hidden="true" className="font-heading text-xl">
        →
      </span>
    </Link>
  );
}

export function HomeFeed() {
  const challenges = useQuery(api.invites.myChallenges) ?? [];
  const active = useQuery(api.sessions.active);

  return (
    <div className="flex flex-col gap-4">
      <AnnouncementCard />
      {challenges.map((challenge) => (
        <ChallengeCard challenge={challenge} key={challenge.id} />
      ))}

      <DailyCard />
      <OnThisDay />

      {active && active.length > 0 ? (
        <section
          aria-labelledby="active-heading"
          className="flex flex-col gap-2"
        >
          <h2
            className="text-xs font-extrabold tracking-[0.15em]"
            id="active-heading"
          >
            YOUR GAMES
          </h2>
          {active.map((game) => (
            <ActiveRow game={game} key={game.id} />
          ))}
        </section>
      ) : null}

      {active && active.length === 0 && challenges.length === 0 ? (
        <Card className="flex items-center gap-3 p-4" shadow="lg" tone="grape">
          <div className="flex flex-1 flex-col gap-2">
            <span className="font-heading text-xl leading-tight font-extrabold">
              Ready for a duel?
            </span>
            <Link
              className="border-ink bg-ink font-heading flex h-11 items-center justify-center rounded-full border-3 font-bold text-white"
              href="/games"
            >
              Start a game
            </Link>
          </div>
          <Sticker name="duo-faceoff" size={110} />
        </Card>
      ) : null}

      <Link
        className="text-center text-sm font-bold underline"
        href={"/join" as Route}
      >
        Have a code? Join a game
      </Link>
    </div>
  );
}
