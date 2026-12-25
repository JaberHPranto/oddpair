"use client";

import { useMutation, useQuery } from "convex/react";
import { useCallback, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { vibrate } from "@/lib/feedback/haptics";
import { api } from "../../../convex/_generated/api";
import { CharacterAvatar } from "../accounts/character-avatar";
import type { AvatarCharacterId } from "../accounts/characters";
import type { Look, Progress } from "../accounts/looks";
import {
  ACCESSORIES,
  isUnlocked,
  PATTERNS,
  unlockProgress,
} from "../accounts/looks";

type Item = (typeof PATTERNS)[number] | (typeof ACCESSORIES)[number];

function LookOption({
  item,
  kind,
  character,
  look,
  progress,
  onWear,
}: {
  item: Item;
  kind: "pattern" | "accessory";
  character: AvatarCharacterId;
  look: Look;
  progress: Progress;
  onWear: (next: Look) => void;
}) {
  const unlocked = isUnlocked(item, progress);
  const preview: Look = { ...look, [kind]: item.id } as Look;
  const worn = look[kind] === item.id;
  const onClick = useCallback(() => onWear(preview), [onWear, preview]);
  const share = Math.round(unlockProgress(item, progress) * 100);
  return (
    <button
      aria-label={
        unlocked
          ? `${item.label}${worn ? ", wearing" : ""}`
          : `${item.label}, locked: ${item.need}`
      }
      aria-pressed={worn}
      className={cn(
        "border-ink flex flex-col items-center gap-1 rounded-2xl border-3 p-2 text-center",
        worn ? "bg-sun shadow-hard-sm" : "bg-white",
        !unlocked && "bg-paper"
      )}
      disabled={!unlocked}
      onClick={onClick}
      type="button"
    >
      <span className={cn(!unlocked && "opacity-40 grayscale")}>
        <CharacterAvatar id={character} look={preview} size={48} />
      </span>
      <span className="text-xs font-extrabold">{item.label}</span>
      {unlocked ? null : (
        <>
          <span className="text-ink-soft text-[10px] leading-tight font-bold">
            🔒 {item.need}
          </span>
          <span className="border-ink block h-1.5 w-full overflow-hidden rounded-full border bg-white">
            <span
              className="bg-coral block h-full"
              style={{ width: `${share}%` }}
            />
          </span>
        </>
      )}
    </button>
  );
}

function Live() {
  const data = useQuery(api.looks.mine);
  const save = useMutation(api.looks.set);
  const [error, setError] = useState<string | null>(null);
  const wear = useCallback(
    (next: Look) => {
      setError(null);
      save({ look: next }).catch((caught: unknown) => {
        vibrate("error");
        setError(caught instanceof Error ? caught.message : "Couldn't save");
      });
    },
    [save]
  );
  if (!data) {
    return null;
  }
  const { progress, look, character } = data;
  const unlockedCount = [...PATTERNS, ...ACCESSORIES].filter((item) =>
    isUnlocked(item, progress)
  ).length;
  return (
    <Card className="flex flex-col gap-3 p-4" tone="white">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-extrabold tracking-[0.15em]">LOOKS</h2>
        <span className="text-xs font-bold">
          {unlockedCount} of {PATTERNS.length + ACCESSORIES.length} unlocked
        </span>
      </div>
      <p className="text-sm font-semibold">
        Play to unlock patterns and accessories for your character.
      </p>
      <h3 className="text-xs font-extrabold">Pattern</h3>
      <div className="grid grid-cols-3 gap-2">
        {PATTERNS.map((item) => (
          <LookOption
            character={character}
            item={item}
            key={item.id}
            kind="pattern"
            look={look}
            onWear={wear}
            progress={progress}
          />
        ))}
      </div>
      <h3 className="text-xs font-extrabold">Accessory</h3>
      <div className="grid grid-cols-3 gap-2">
        {ACCESSORIES.map((item) => (
          <LookOption
            character={character}
            item={item}
            key={item.id}
            kind="accessory"
            look={look}
            onWear={wear}
            progress={progress}
          />
        ))}
      </div>
      {error ? (
        <p className="text-coral-text text-sm font-extrabold" role="alert">
          {error}
        </p>
      ) : null}
    </Card>
  );
}

/** Profile card for unlockable avatar patterns and accessories. */
export function LooksCard() {
  return hasBackend ? <Live /> : null;
}
