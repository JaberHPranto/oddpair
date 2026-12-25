"use client";

import { useQuery } from "convex/react";
import type { Route } from "next";
import Link from "next/link";
import { hasBackend } from "@/components/providers/convex-provider";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/chip";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { getGame } from "../games/catalog";
import { HighlightList } from "./highlight-list";
import { OnThisDay } from "./on-this-day";

const RESULT_TONE = { win: "mint", draw: "paper", loss: "coral" } as const;
const RESULT_TEXT = { win: "Won", draw: "Draw", loss: "Lost" } as const;

function Live({ duoId }: { duoId: Id<"duos"> }) {
  const stats = useQuery(api.stats.duo, { duoId });
  if (stats === undefined) {
    return <p className="font-bold">Loading…</p>;
  }
  if (stats === null) {
    return <p className="font-bold">This duo isn't yours.</p>;
  }
  const partner = stats.partner?.displayName ?? "them";
  const { headToHead } = stats;
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex items-center gap-3 p-4" shadow="lg" tone="sky">
        {stats.partner?.avatarCharacter ? (
          <CharacterAvatar
            id={stats.partner.avatarCharacter}
            look={stats.partner.look}
            size={64}
          />
        ) : null}
        <div className="flex flex-1 flex-col">
          <span className="text-xs font-extrabold tracking-[0.15em]">
            YOU VS
          </span>
          <h1 className="font-display text-[28px] leading-none">@{partner}</h1>
        </div>
        <div className="text-center">
          <span className="font-display text-3xl leading-none">
            {headToHead.mine}:{headToHead.theirs}
          </span>
          <span className="block text-xs font-extrabold">
            {headToHead.draws} draws
          </span>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <Card className="p-3 text-center" shadow="sm" tone="white">
          <span className="text-xs font-extrabold tracking-[0.15em]">
            STREAK
          </span>
          <p className="font-display text-2xl">
            {stats.streak
              ? `${stats.streak.length} ${RESULT_TEXT[stats.streak.result].toLowerCase()}`
              : "—"}
          </p>
        </Card>
        <Card className="p-3 text-center" shadow="sm" tone="white">
          <span className="text-xs font-extrabold tracking-[0.15em]">
            BEST WIN RUN
          </span>
          <p className="font-display text-2xl">{stats.bestStreak}</p>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Link
          className="border-ink bg-sun shadow-hard-sm font-heading flex h-12 items-center justify-center rounded-full border-3 text-sm font-extrabold"
          href={`/daily/${duoId}` as Route}
        >
          Daily question →
        </Link>
        <Link
          className="border-ink bg-bubblegum shadow-hard-sm font-heading flex h-12 items-center justify-center rounded-full border-3 text-sm font-extrabold"
          href={`/duo/${duoId}/book` as Route}
        >
          Memory book →
        </Link>
      </div>

      <OnThisDay partnerId={stats.partner?.id as Id<"users"> | undefined} />

      {stats.byGame.length > 0 ? (
        <section aria-labelledby="per-game" className="flex flex-col gap-2">
          <h2
            className="text-xs font-extrabold tracking-[0.15em]"
            id="per-game"
          >
            BY GAME (RANKED)
          </h2>
          {stats.byGame.map((row) => (
            <div
              className="flex items-center justify-between border-b-2 border-dashed py-1.5"
              key={row.gameId}
            >
              <span className="font-bold">
                {getGame(row.gameId as Parameters<typeof getGame>[0]).name}
              </span>
              <span className="font-heading font-extrabold">
                {row.wins}W · {row.draws}D · {row.losses}L
              </span>
            </div>
          ))}
        </section>
      ) : null}

      {stats.recent.length > 0 ? (
        <section aria-labelledby="recent" className="flex flex-col gap-2">
          <h2 className="text-xs font-extrabold tracking-[0.15em]" id="recent">
            RECENT GAMES
          </h2>
          {stats.recent.map((game) => (
            <Link
              className="border-ink flex items-center gap-3 rounded-[16px] border-3 bg-white p-2.5"
              href={`/replay/${game.sessionId}` as Route}
              key={game.sessionId}
            >
              <span className="flex-1 font-bold">
                {getGame(game.gameId).name}
              </span>
              <Pill tone={RESULT_TONE[game.result]}>
                {RESULT_TEXT[game.result]}
              </Pill>
              <span className="text-sm font-bold underline">Replay</span>
            </Link>
          ))}
        </section>
      ) : null}

      <HighlightList
        partnerId={stats.partner?.id as Id<"users"> | undefined}
        title="YOUR HIGHLIGHTS"
      />
    </div>
  );
}

/** Everything about one duo: head-to-head, streaks, games, highlights. */
export function DuoPage({ duoId }: { duoId: string }) {
  return (
    <div className="flex flex-col gap-4">
      <Link className="font-heading font-bold" href={"/profile" as Route}>
        ← Profile
      </Link>
      {hasBackend ? (
        <Live duoId={duoId as Id<"duos">} />
      ) : (
        <p className="font-bold">Needs the backend.</p>
      )}
    </div>
  );
}
