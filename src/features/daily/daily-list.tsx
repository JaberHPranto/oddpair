"use client";

import { useQuery } from "convex/react";
import type { Route } from "next";
import Link from "next/link";
import { hasBackend } from "@/components/providers/convex-provider";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/chip";
import { Sticker } from "@/components/ui/sticker";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import { api } from "../../../convex/_generated/api";

function status(answered: boolean, partnerAnswered: boolean) {
  if (answered && partnerAnswered) {
    return { text: "Unlocked", tone: "mint" as const };
  }
  if (answered) {
    return { text: "Waiting for them", tone: "paper" as const };
  }
  return {
    text: partnerAnswered ? "They answered!" : "New",
    tone: "sun" as const,
  };
}

function Live() {
  const duos = useQuery(api.daily.overview);
  if (duos === undefined) {
    return <p className="font-bold">Loading…</p>;
  }
  if (duos.length === 0) {
    return (
      <Card
        className="flex flex-col items-center gap-3 p-6 text-center"
        tone="paper"
      >
        <Sticker name="duo-cozy" size={140} />
        <p className="font-bold">
          Finish a game with someone to unlock a daily question together.
        </p>
      </Card>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {duos.map((duo) => {
        const badge = status(duo.answered, duo.partnerAnswered);
        return (
          <li key={duo.duoId}>
            <Link
              className="border-ink shadow-hard-sm flex items-center gap-3 rounded-[20px] border-3 bg-white p-3"
              href={`/daily/${duo.duoId}` as Route}
            >
              {duo.partner?.avatarCharacter ? (
                <CharacterAvatar
                  id={duo.partner.avatarCharacter}
                  look={duo.partner.look}
                  size={44}
                />
              ) : null}
              <span className="font-heading flex-1 font-extrabold">
                @{duo.partner?.displayName}
              </span>
              <Pill tone={badge.tone}>{badge.text}</Pill>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Daily question per duo partner. */
export function DailyList() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-[34px] leading-none">Daily question</h1>
      <p className="font-semibold">
        One question a day with each of your duos. Answers unlock when you've
        both replied.
      </p>
      {hasBackend ? (
        <Live />
      ) : (
        <p className="font-bold">Needs the backend to be configured.</p>
      )}
    </div>
  );
}
