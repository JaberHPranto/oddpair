"use client";

import { useMutation, useQuery } from "convex/react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ChangeEvent } from "react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import { api } from "../../../convex/_generated/api";
import { HighlightList } from "../duo/highlight-list";

/** Personal stats across all duos. */
export function StatsCard() {
  const stats = useQuery(api.stats.mine);
  if (!stats) {
    return null;
  }
  const { totals } = stats;
  const items = [
    { label: "Points", value: stats.points },
    { label: "Games", value: totals.games },
    { label: "Wins", value: totals.wins },
    { label: "Best run", value: stats.bestStreak },
  ];
  return (
    <Card
      className="grid grid-cols-4 gap-1 p-3 text-center"
      shadow="sm"
      tone="white"
    >
      {items.map((item) => (
        <div key={item.label}>
          <p className="font-display text-2xl leading-none">{item.value}</p>
          <p className="text-[11px] font-extrabold tracking-wide">
            {item.label.toUpperCase()}
          </p>
        </div>
      ))}
    </Card>
  );
}

/** "Your duos" with links to each duo page. */
export function DuoList() {
  const duos = useQuery(api.duos.mine);
  if (duos === undefined) {
    return null;
  }
  if (duos.length === 0) {
    return (
      <Card className="flex items-center gap-3 p-3" shadow="sm" tone="paper">
        <span aria-hidden="true" className="text-3xl">
          🦊🐰
        </span>
        <p className="text-sm font-bold">
          No duos yet. Finish a game with another signed-in player and they'll
          show up here with your head-to-head.
        </p>
      </Card>
    );
  }
  return (
    <section aria-labelledby="duos-heading" className="flex flex-col gap-2">
      <h2
        className="text-xs font-extrabold tracking-[0.15em]"
        id="duos-heading"
      >
        YOUR DUOS
      </h2>
      {duos.map((duo) => (
        <Link
          className="border-ink flex items-center gap-3 rounded-[18px] border-3 bg-white p-2.5"
          href={`/duo/${duo.id}` as Route}
          key={duo.id}
        >
          {duo.partner?.avatarCharacter ? (
            <CharacterAvatar
              id={duo.partner.avatarCharacter}
              look={duo.partner.look}
              size={40}
            />
          ) : null}
          <span className="font-heading flex-1 font-extrabold">
            @{duo.partner?.displayName}
          </span>
          <span className="font-display">
            {duo.myWins}:{duo.theirWins}
          </span>
          <span
            className={
              duo.online
                ? "bg-mint size-3 rounded-full"
                : "bg-sand size-3 rounded-full"
            }
          />
        </Link>
      ))}
    </section>
  );
}

export function MyHighlights() {
  return <HighlightList title="HIGHLIGHTS" />;
}

function ExportButton() {
  const [want, setWant] = useState(false);
  const data = useQuery(api.users.exportData, want ? {} : "skip");
  const start = useCallback(() => setWant(true), []);
  if (want && data) {
    const href = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(data, null, 2))}`;
    return (
      <a
        className="font-heading text-center font-bold underline"
        download="oddpair-data.json"
        href={href}
      >
        Download my data (JSON)
      </a>
    );
  }
  return (
    <Button disabled={want} onClick={start} tone="paper">
      {want ? "Preparing…" : "Export my data"}
    </Button>
  );
}

function DeleteAccount() {
  const remove = useMutation(api.users.deleteAccount);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(false);
  const show = useCallback(() => setOpen(true), []);
  const onType = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setTyped(event.target.value),
    []
  );
  const confirm = useCallback(async () => {
    setPending(true);
    await remove({ confirm: "DELETE" });
    router.replace("/");
  }, [remove, router]);
  if (!open) {
    return (
      <button
        className="text-coral-text text-sm font-bold underline"
        onClick={show}
        type="button"
      >
        Delete my account
      </button>
    );
  }
  return (
    <Card className="flex flex-col gap-2 p-3" tone="white">
      <p className="text-sm font-bold">
        This deletes your account, scores, duos, highlights and daily answers.
        It can't be undone. Type DELETE to confirm.
      </p>
      <input
        aria-label="Type DELETE to confirm"
        className="border-ink h-11 rounded-full border-3 px-4 font-bold"
        onChange={onType}
        value={typed}
      />
      <Button
        disabled={typed !== "DELETE" || pending}
        onClick={confirm}
        tone="coral"
      >
        Delete forever
      </Button>
    </Card>
  );
}

/** Export and delete. */
export function DataCard() {
  return (
    <section aria-labelledby="data-heading" className="flex flex-col gap-2">
      <h2
        className="text-xs font-extrabold tracking-[0.15em]"
        id="data-heading"
      >
        YOUR DATA
      </h2>
      <ExportButton />
      <DeleteAccount />
    </section>
  );
}
