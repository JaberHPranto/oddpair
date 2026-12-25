"use client";

import { useMutation, useQuery } from "convex/react";
import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useState } from "react";
import { Toggle } from "@/components/ui/toggle";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import type { GameId } from "../../games/catalog";
import { errorText, inputClass, Panel, SmallButton, Table } from "./kit";

function GameToggle({
  gameId,
  enabled,
  name,
}: {
  gameId: GameId;
  enabled: boolean;
  name: string;
}) {
  const set = useMutation(api.admin.config.setGameEnabled);
  const onChange = useCallback(
    (next: boolean) => {
      const sure =
        next ||
        // biome-ignore lint/suspicious/noAlert: turning a game off ends live games, so confirm
        window.confirm(
          `Turn off ${name}? Open and running games of it will be called off.`
        );
      if (sure) {
        set({ gameId, enabled: next }).catch(() => undefined);
      }
    },
    [gameId, name, set]
  );
  return (
    <Toggle checked={enabled} label={`${name} on`} onCheckedChange={onChange} />
  );
}

function RemoveWord({ id }: { id: Id<"customWords"> }) {
  const remove = useMutation(api.words.remove);
  const onClick = useCallback(
    () => remove({ id }).catch(() => undefined),
    [id, remove]
  );
  return <SmallButton onClick={onClick}>Remove</SmallButton>;
}

function Words() {
  const words = useQuery(api.words.list) ?? [];
  const add = useMutation(api.words.add);
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const onFirst = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setFirst(event.target.value),
    []
  );
  const onSecond = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setSecond(event.target.value),
    []
  );
  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      try {
        const pair = await add({ first, second });
        setMessage(`Added "${pair}"`);
        setFirst("");
        setSecond("");
      } catch (error) {
        setMessage(errorText(error));
      }
    },
    [add, first, second]
  );
  return (
    <Panel title={`Word Chain custom pairs (${words.length})`}>
      <form className="flex flex-wrap items-center gap-2" onSubmit={submit}>
        <input
          aria-label="First word"
          className={inputClass}
          onChange={onFirst}
          placeholder="front"
          value={first}
        />
        <span>+</span>
        <input
          aria-label="Second word"
          className={inputClass}
          onChange={onSecond}
          placeholder="porch"
          value={second}
        />
        <SmallButton tone="mint" type="submit">
          Add pair
        </SmallButton>
        {message ? <span className="text-sm font-bold">{message}</span> : null}
      </form>
      <Table
        head={["Pair", ""]}
        rows={words.map((word) => [
          word.pair,
          <RemoveWord id={word.id} key={word.id} />,
        ])}
      />
    </Panel>
  );
}

/** Games on/off and custom Word Chain words. */
export function GamesTab() {
  const games = useQuery(api.admin.config.games) ?? [];
  return (
    <div className="flex flex-col gap-4">
      <Panel title="Games">
        <Table
          head={["Game", "Type", "On"]}
          rows={games.map((game) => [
            game.name,
            [
              game.usesAi ? "AI" : "Rules",
              game.playable ? "" : "(not built)",
            ].join(" "),
            <GameToggle
              enabled={game.enabled}
              gameId={game.id}
              key={game.id}
              name={game.name}
            />,
          ])}
        />
        <p className="text-ink-muted text-xs font-semibold">
          Credit costs and AI limits are under Settings.
        </p>
      </Panel>
      <Words />
    </div>
  );
}
