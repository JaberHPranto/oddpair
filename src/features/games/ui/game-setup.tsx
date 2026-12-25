"use client";

import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Stepper } from "@/components/ui/stepper";
import { Toggle } from "@/components/ui/toggle";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import { AiCostNote, useAiStart } from "@/features/credits/ai-badges";
import { cn } from "@/lib/cn";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import type { BestOf, ConfigOption, GameId, GameMode } from "../catalog";
import { BEST_OF, getGame, MODE_LABELS } from "../catalog";
import { getEngine } from "../registry";
import { GameGlyph } from "./game-glyph";

type OptionValue = number | boolean | string;
type Config = Record<string, OptionValue>;
type Opponent =
  | { kind: "invite" }
  | { kind: "duo"; userId: Id<"users">; name: string };

function ModeCard({
  mode,
  selected,
  onSelect,
}: {
  mode: GameMode;
  selected: boolean;
  onSelect: (mode: GameMode) => void;
}) {
  const onClick = useCallback(() => onSelect(mode), [mode, onSelect]);
  return (
    <button
      aria-pressed={selected}
      className={cn(
        "border-ink flex flex-1 flex-col items-start gap-0.5 rounded-[18px] border-3 p-3 text-left",
        selected ? "bg-ink text-white" : "bg-white"
      )}
      onClick={onClick}
      type="button"
    >
      <span className="font-heading font-extrabold">
        {MODE_LABELS[mode].title}
      </span>
      <span
        className={cn(
          "text-xs font-semibold",
          selected ? "text-white/80" : "text-ink-soft"
        )}
      >
        {MODE_LABELS[mode].note}
      </span>
    </button>
  );
}

function ChoiceChip({
  value,
  label,
  selected,
  onSelect,
}: {
  value: string | number;
  label: string;
  selected: boolean;
  onSelect: (value: OptionValue) => void;
}) {
  const onClick = useCallback(() => onSelect(value), [onSelect, value]);
  return (
    <Chip onClick={onClick} selected={selected}>
      {label}
    </Chip>
  );
}

function OptionRow({
  option,
  value,
  onChange,
}: {
  option: ConfigOption;
  value: OptionValue;
  onChange: (key: string, value: OptionValue) => void;
}) {
  const set = useCallback(
    (next: OptionValue) => onChange(option.key, next),
    [onChange, option.key]
  );
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <span className="flex flex-col">
        <span className="font-bold">{option.label}</span>
        {option.kind === "toggle" && option.note ? (
          <span className="text-ink-muted text-xs font-semibold">
            {option.note}
          </span>
        ) : null}
      </span>
      {option.kind === "choice" ? (
        <div className="flex flex-wrap justify-end gap-1.5">
          {option.choices.map((choice) => (
            <ChoiceChip
              key={String(choice.value)}
              label={choice.label}
              onSelect={set}
              selected={value === choice.value}
              value={choice.value}
            />
          ))}
        </div>
      ) : null}
      {option.kind === "stepper" ? (
        <Stepper
          label={option.label}
          max={option.max}
          min={option.min}
          onChange={set}
          value={Number(value)}
        />
      ) : null}
      {option.kind === "toggle" ? (
        <Toggle
          checked={Boolean(value)}
          label={option.label}
          onCheckedChange={set}
        />
      ) : null}
    </div>
  );
}

function BestOfChip({
  value,
  selected,
  onSelect,
}: {
  value: BestOf;
  selected: boolean;
  onSelect: (value: BestOf) => void;
}) {
  const onClick = useCallback(() => onSelect(value), [onSelect, value]);
  return (
    <Chip onClick={onClick} selected={selected}>
      {value === 1 ? "1 round" : `Best of ${value}`}
    </Chip>
  );
}

interface DuoRow {
  id: string;
  myWins: number;
  online: boolean;
  partner: {
    displayName: string | null;
    avatarCharacter: string | null;
  } | null;
  partnerId: Id<"users">;
  theirWins: number;
}

function lastSeenText(duo: DuoRow) {
  if (duo.online) {
    return "Online";
  }
  return "Offline · gets a ping";
}

function DuoOption({
  duo,
  selected,
  onSelect,
}: {
  duo: DuoRow;
  selected: boolean;
  onSelect: (opponent: Opponent) => void;
}) {
  const name = duo.partner?.displayName ?? "Player";
  const onClick = useCallback(
    () => onSelect({ kind: "duo", userId: duo.partnerId, name }),
    [duo.partnerId, name, onSelect]
  );
  const character = duo.partner?.avatarCharacter;
  return (
    <button
      aria-pressed={selected}
      className={cn(
        "border-ink flex items-center gap-3 rounded-[18px] border-3 p-2.5 text-left",
        selected ? "bg-sun" : "bg-white"
      )}
      onClick={onClick}
      type="button"
    >
      <span className="relative">
        {character ? (
          <CharacterAvatar
            id={character as Parameters<typeof CharacterAvatar>[0]["id"]}
            size={44}
          />
        ) : null}
        <span
          aria-hidden="true"
          className={cn(
            "border-ink absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full border-2",
            duo.online ? "bg-mint" : "bg-sand"
          )}
        />
      </span>
      <span className="flex flex-1 flex-col">
        <span className="font-heading font-extrabold">@{name}</span>
        <span className="text-ink-soft text-xs font-semibold">
          {lastSeenText(duo)} · {duo.myWins} : {duo.theirWins}
        </span>
      </span>
    </button>
  );
}

function InviteNewOption({
  selected,
  onSelect,
}: {
  selected: boolean;
  onSelect: (opponent: Opponent) => void;
}) {
  const onClick = useCallback(() => onSelect({ kind: "invite" }), [onSelect]);
  return (
    <button
      aria-pressed={selected}
      className={cn(
        "border-ink flex items-center gap-3 rounded-[18px] border-3 border-dashed p-2.5 text-left",
        selected ? "bg-sun" : "bg-white"
      )}
      onClick={onClick}
      type="button"
    >
      <span className="border-ink bg-paper flex size-11 items-center justify-center rounded-full border-3 text-xl font-extrabold">
        +
      </span>
      <span className="flex flex-col">
        <span className="font-heading font-extrabold">Invite someone new</span>
        <span className="text-ink-soft text-xs font-semibold">
          Share a link, code or QR
        </span>
      </span>
    </button>
  );
}

function PlayWith({
  opponent,
  onSelect,
}: {
  opponent: Opponent;
  onSelect: (opponent: Opponent) => void;
}) {
  const duos = (useQuery(api.duos.mine) ?? []) as DuoRow[];
  return (
    <div className="flex flex-col gap-2">
      {duos.map((duo) => (
        <DuoOption
          duo={duo}
          key={duo.id}
          onSelect={onSelect}
          selected={
            opponent.kind === "duo" && opponent.userId === duo.partnerId
          }
        />
      ))}
      <InviteNewOption
        onSelect={onSelect}
        selected={opponent.kind === "invite"}
      />
    </div>
  );
}

function errorText(error: unknown) {
  if (error instanceof ConvexError) {
    const { code } = error.data as { code?: string };
    if (code === "GAME_DISABLED") {
      return "This game is resting for now.";
    }
    const { message } = error.data as { message?: string };
    if (message) {
      return message;
    }
  }
  return "Couldn't start the game. Try again.";
}

function ctaLabel(mode: GameMode, opponent: Opponent) {
  if (mode === "together") {
    return "Start on this phone";
  }
  return opponent.kind === "duo"
    ? `Challenge @${opponent.name}`
    : "Create invite";
}

const READY = { ready: true, note: null };
function useLiveAiGate(usesAi: boolean) {
  const start = useAiStart("story-spark");
  return usesAi ? start : READY;
}
function usePreviewAiGate() {
  return READY;
}
/** AI games need credits and AI switched on before the start button works. */
const useAiGate: (usesAi: boolean) => { ready: boolean; note: string | null } =
  hasBackend ? useLiveAiGate : usePreviewAiGate;

function useLiveCreate() {
  return useMutation(api.sessions.create);
}
function usePreviewCreate() {
  return null;
}
/** No Convex client in preview mode, so no mutation hook either. */
const useCreateSession = hasBackend ? useLiveCreate : usePreviewCreate;

/** Pick mode, options and opponent, then start or invite. */
export function GameSetup({ gameId }: { gameId: GameId }) {
  const game = getGame(gameId);
  const engine = getEngine(gameId);
  const router = useRouter();
  const [mode, setMode] = useState<GameMode>("live");
  const [config, setConfig] = useState<Config>(() => ({
    ...(engine?.defaultConfig as Config),
  }));
  const [bestOf, setBestOf] = useState<BestOf>(1);
  const [opponent, setOpponent] = useState<Opponent>({ kind: "invite" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const create = useCreateSession();
  const aiStart = useAiGate(game.usesAi);

  const setOption = useCallback(
    (key: string, value: OptionValue) =>
      setConfig((current) => ({ ...current, [key]: value })),
    []
  );

  const start = useCallback(async () => {
    if (!create) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      const { sessionId } = await create({
        gameId,
        mode,
        bestOf,
        config,
        challengeUserId:
          mode !== "together" && opponent.kind === "duo"
            ? opponent.userId
            : undefined,
      });
      router.push(`/game/${sessionId}` as Route);
    } catch (caught) {
      setError(errorText(caught));
      setPending(false);
    }
  }, [bestOf, config, create, gameId, mode, opponent, router]);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        <Link
          aria-label="Back to games"
          className="font-heading -ml-2 flex size-11 items-center justify-center text-2xl font-extrabold"
          href="/games"
        >
          ←
        </Link>
        <GameGlyph game={game} size={52} />
        <div className="flex flex-col">
          <h1 className="font-display text-[26px] leading-none">{game.name}</h1>
          <span className="text-ink-soft text-sm font-semibold">
            {game.tagline}
          </span>
        </div>
      </header>

      <p className="font-semibold">{game.howTo}</p>

      <section aria-labelledby="mode-heading" className="flex flex-col gap-2">
        <h2
          className="text-xs font-extrabold tracking-[0.15em]"
          id="mode-heading"
        >
          HOW DO YOU PLAY?
        </h2>
        <div className="flex gap-2">
          {game.modes.map((option) => (
            <ModeCard
              key={option}
              mode={option}
              onSelect={setMode}
              selected={mode === option}
            />
          ))}
        </div>
      </section>

      <Card
        className="flex flex-col divide-y-2 divide-dashed px-4 py-1"
        shadow="sm"
        tone="white"
      >
        {game.options.map((option) => (
          <OptionRow
            key={option.key}
            onChange={setOption}
            option={option}
            value={config[option.key] ?? false}
          />
        ))}
        <div className="flex flex-wrap gap-2 py-3">
          {BEST_OF.map((value) => (
            <BestOfChip
              key={value}
              onSelect={setBestOf}
              selected={bestOf === value}
              value={value}
            />
          ))}
        </div>
      </Card>

      {mode === "together" ? null : (
        <section aria-labelledby="with-heading" className="flex flex-col gap-2">
          <h2
            className="text-xs font-extrabold tracking-[0.15em]"
            id="with-heading"
          >
            PLAY WITH
          </h2>
          {hasBackend ? (
            <PlayWith onSelect={setOpponent} opponent={opponent} />
          ) : (
            <InviteNewOption onSelect={setOpponent} selected />
          )}
        </section>
      )}

      {game.usesAi ? <AiCostNote note={aiStart.note} /> : null}

      {error ? (
        <p className="text-coral-text font-extrabold" role="alert">
          {error}
        </p>
      ) : null}

      <Button
        block
        disabled={pending || !hasBackend || !aiStart.ready}
        onClick={start}
        raised
        size="lg"
        tone="coral"
      >
        {pending ? "Starting…" : ctaLabel(mode, opponent)}
      </Button>
    </div>
  );
}
