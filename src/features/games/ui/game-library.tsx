"use client";

import type { Route } from "next";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { Chip, Pill } from "@/components/ui/chip";
import { AiBadge } from "@/features/credits/ai-badges";
import { cn } from "@/lib/cn";
import type { GameCategory, GameId, GameMeta } from "../catalog";
import { GAMES } from "../catalog";
import { GameGlyph } from "./game-glyph";
import { SortableList } from "./sortable-list";
import { useFavorites } from "./use-favorites";

const FILTERS: { id: GameCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "puzzle", label: "Puzzle" },
  { id: "word", label: "Word" },
  { id: "couple", label: "Couple" },
  { id: "cards", label: "Cards" },
];

const gameKey = (game: GameMeta) => game.id;
const gameName = (game: GameMeta) => game.name;

function StarButton({
  game,
  pinned,
  onToggle,
}: {
  game: GameMeta;
  pinned: boolean;
  onToggle: (id: GameId) => void;
}) {
  const onClick = useCallback(
    () => onToggle(game.id as GameId),
    [game.id, onToggle]
  );
  return (
    <button
      aria-label={pinned ? `Unpin ${game.name}` : `Pin ${game.name}`}
      aria-pressed={pinned}
      className="flex size-11 shrink-0 items-center justify-center"
      onClick={onClick}
      type="button"
    >
      <svg
        aria-hidden="true"
        fill={pinned ? "var(--color-sun)" : "none"}
        height="24"
        stroke="var(--color-ink)"
        strokeLinejoin="round"
        strokeWidth="2.5"
        viewBox="0 0 24 24"
        width="24"
      >
        <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
      </svg>
    </button>
  );
}

function GameRow({
  game,
  pinned,
  onToggle,
}: {
  game: GameMeta;
  pinned: boolean;
  onToggle: (id: GameId) => void;
}) {
  const body = (
    <>
      <GameGlyph game={game} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-heading truncate text-[17px] font-extrabold">
          {game.name}
        </span>
        <span className="text-ink-soft truncate text-sm font-semibold">
          {game.tagline}
        </span>
      </span>
      {game.usesAi ? <AiBadge /> : null}
    </>
  );
  return (
    <div
      className={cn(
        "border-ink flex items-center gap-3 rounded-[20px] border-3 bg-white py-2 pr-1 pl-2",
        game.playable ? "shadow-hard-sm" : "opacity-70"
      )}
    >
      {game.playable ? (
        <Link
          className="flex min-w-0 flex-1 items-center gap-3"
          href={`/games/${game.id}` as Route}
        >
          {body}
        </Link>
      ) : (
        <span className="flex min-w-0 flex-1 items-center gap-3">
          {body}
          <Pill tone="paper">Soon</Pill>
        </span>
      )}
      <StarButton game={game} onToggle={onToggle} pinned={pinned} />
    </div>
  );
}

/** Games tab: favorites (drag to reorder) on top, then everything else. */
export function GameLibrary() {
  const { ids, save } = useFavorites();
  const [filter, setFilter] = useState<GameCategory | "all">("all");

  const toggle = useCallback(
    (id: GameId) =>
      save(
        ids.includes(id) ? ids.filter((entry) => entry !== id) : [...ids, id]
      ),
    [ids, save]
  );

  const pinned = useMemo(
    () =>
      ids
        .map((id) => GAMES.find((game) => game.id === id))
        .filter((game): game is (typeof GAMES)[number] => Boolean(game)),
    [ids]
  );
  const rest = GAMES.filter(
    (game) =>
      !ids.includes(game.id) && (filter === "all" || game.category === filter)
  );

  const reorder = useCallback(
    (next: (typeof GAMES)[number][]) => save(next.map((game) => game.id)),
    [save]
  );
  const renderPinned = useCallback(
    (game: (typeof GAMES)[number]) => (
      <GameRow game={game} onToggle={toggle} pinned />
    ),
    [toggle]
  );

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-[40px] leading-none">Games</h1>

      {pinned.length > 0 ? (
        <section
          aria-labelledby="pinned-heading"
          className="flex flex-col gap-3"
        >
          <h2
            className="text-xs font-extrabold tracking-[0.15em]"
            id="pinned-heading"
          >
            PINNED
          </h2>
          <SortableList
            getKey={gameKey}
            getLabel={gameName}
            items={pinned}
            onReorder={reorder}
            render={renderPinned}
          />
        </section>
      ) : null}

      <section aria-labelledby="all-heading" className="flex flex-col gap-3">
        <h2
          className="text-xs font-extrabold tracking-[0.15em]"
          id="all-heading"
        >
          ALL GAMES
        </h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((option) => (
            <FilterChip
              id={option.id}
              key={option.id}
              label={option.label}
              onSelect={setFilter}
              selected={filter === option.id}
            />
          ))}
        </div>
        <ul className="flex flex-col gap-3">
          {rest.map((game) => (
            <li key={game.id}>
              <GameRow game={game} onToggle={toggle} pinned={false} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function FilterChip({
  id,
  label,
  selected,
  onSelect,
}: {
  id: GameCategory | "all";
  label: string;
  selected: boolean;
  onSelect: (id: GameCategory | "all") => void;
}) {
  const onClick = useCallback(() => onSelect(id), [id, onSelect]);
  return (
    <Chip onClick={onClick} selected={selected}>
      {label}
    </Chip>
  );
}
