"use client";

import { useQuery } from "convex/react";
import { useCallback, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Sticker } from "@/components/ui/sticker";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import { cn } from "@/lib/cn";
import { api } from "../../../convex/_generated/api";
import { GAMES } from "../games/catalog";

type Period = "month" | "all";

const COMPETITIVE = GAMES.filter((game) => game.playable && game.competitive);

function PeriodTab({
  value,
  current,
  onSelect,
}: {
  value: Period;
  current: Period;
  onSelect: (value: Period) => void;
}) {
  const onClick = useCallback(() => onSelect(value), [onSelect, value]);
  return (
    <button
      aria-pressed={current === value}
      className={cn(
        "font-heading flex-1 rounded-full py-2 font-extrabold",
        current === value ? "bg-ink text-white" : "bg-transparent"
      )}
      onClick={onClick}
      type="button"
    >
      {value === "month" ? "This month" : "All time"}
    </button>
  );
}

function GameChip({
  id,
  label,
  selected,
  onSelect,
}: {
  id: string;
  label: string;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const onClick = useCallback(() => onSelect(id), [id, onSelect]);
  return (
    <Chip onClick={onClick} selected={selected}>
      {label}
    </Chip>
  );
}

const MEDALS = ["🥇", "🥈", "🥉"];

function Board({ period, gameId }: { period: Period; gameId: string }) {
  const data = useQuery(api.ranks.board, { period, gameId });
  if (data === undefined) {
    return <p className="font-bold">Loading…</p>;
  }
  if (data.entries.length === 0) {
    return (
      <Card
        className="flex flex-col items-center gap-3 p-6 text-center"
        tone="paper"
      >
        <Sticker name="duo-celebrate" size={130} />
        <p className="font-bold">
          No ranked games yet. Win against another signed-in player to get on
          the board.
        </p>
      </Card>
    );
  }
  return (
    <>
      <ol className="flex flex-col gap-2">
        {data.entries.map((entry) => (
          <li
            className="border-ink flex items-center gap-3 rounded-[18px] border-3 bg-white p-2.5"
            key={entry.player?.id}
          >
            <span className="font-display w-8 text-center text-lg">
              {MEDALS[entry.rank - 1] ?? entry.rank}
            </span>
            {entry.player?.avatarCharacter ? (
              <CharacterAvatar
                id={entry.player.avatarCharacter}
                look={entry.player.look}
                size={38}
              />
            ) : null}
            <span className="font-heading min-w-0 flex-1 truncate font-extrabold">
              @{entry.player?.displayName}
            </span>
            <span className="text-ink-muted text-xs font-bold">
              {entry.wins}W {entry.draws}D {entry.losses}L
            </span>
            <span className="font-display text-xl">{entry.points}</span>
          </li>
        ))}
      </ol>
      {data.me ? (
        <div className="border-ink bg-sun shadow-hard sticky bottom-24 flex items-center gap-3 rounded-[18px] border-3 p-3">
          <span className="font-display w-8 text-center text-lg">
            {data.me.rank}
          </span>
          <span className="font-heading flex-1 font-extrabold">
            You{data.me.hidden ? " (hidden from others)" : ""}
          </span>
          <span className="text-xs font-bold">
            {data.me.wins}W {data.me.draws}D {data.me.losses}L
          </span>
          <span className="font-display text-xl">{data.me.points}</span>
        </div>
      ) : null}
    </>
  );
}

/** Ranks: win 3 · draw 1 · loss 0, this month (Dhaka) or all time. */
export function RanksBoard() {
  const [period, setPeriod] = useState<Period>("month");
  const [gameId, setGameId] = useState("all");
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-[40px] leading-none">Ranks</h1>
      <div className="border-ink flex rounded-full border-3 bg-white p-1">
        <PeriodTab current={period} onSelect={setPeriod} value="month" />
        <PeriodTab current={period} onSelect={setPeriod} value="all" />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <GameChip
          id="all"
          label="All games"
          onSelect={setGameId}
          selected={gameId === "all"}
        />
        {COMPETITIVE.map((game) => (
          <GameChip
            id={game.id}
            key={game.id}
            label={game.name}
            onSelect={setGameId}
            selected={gameId === game.id}
          />
        ))}
      </div>
      <p className="text-ink-soft text-xs font-semibold">
        Win 3 · draw 1 · loss 0. Only games between two signed-in players count,
        up to 5 a day per opponent. The month resets on the 1st (Dhaka time).
      </p>
      {hasBackend ? (
        <Board gameId={gameId} period={period} />
      ) : (
        <p className="font-bold">Needs the backend.</p>
      )}
    </div>
  );
}
