"use client";

import { useMutation, useQuery } from "convex/react";
import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { errorText, inputClass, Panel, SmallButton, Table } from "./kit";

const list = (text: string) =>
  text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

function RemoveFlag({ id }: { id: Id<"featureFlags"> }) {
  const remove = useMutation(api.admin.flags.remove);
  const onClick = useCallback(
    () => remove({ id }).catch(() => undefined),
    [id, remove]
  );
  return (
    <SmallButton onClick={onClick} tone="coral">
      Delete
    </SmallButton>
  );
}

/** Feature flags: on/off, rollout %, and targeting by role or player. */
export function FlagsTab() {
  const flags = useQuery(api.admin.flags.list) ?? [];
  const save = useMutation(api.admin.flags.save);
  const [key, setKey] = useState("");
  const [percentage, setPercentage] = useState("100");
  const [roles, setRoles] = useState("");
  const [usernames, setUsernames] = useState("");
  const [description, setDescription] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const bind =
    (set: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) =>
      set(event.target.value);
  const onEnabled = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setEnabled(event.target.checked),
    []
  );
  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      try {
        await save({
          key,
          enabled,
          percentage: Number(percentage),
          roles: list(roles),
          usernames: list(usernames),
          description,
        });
        setMessage(`Saved ${key}`);
      } catch (error) {
        setMessage(errorText(error));
      }
    },
    [description, enabled, key, percentage, roles, save, usernames]
  );
  return (
    <div className="flex flex-col gap-4">
      <Panel title="Add or update a flag">
        <form className="grid gap-2 md:grid-cols-3" onSubmit={submit}>
          <input
            aria-label="Key"
            className={inputClass}
            onChange={bind(setKey)}
            placeholder="key (e.g. new-home)"
            value={key}
          />
          <input
            aria-label="Rollout percent"
            className={inputClass}
            onChange={bind(setPercentage)}
            placeholder="0–100"
            value={percentage}
          />
          <input
            aria-label="Roles"
            className={inputClass}
            onChange={bind(setRoles)}
            placeholder="Roles: user, superuser, guest (blank = all)"
            value={roles}
          />
          <input
            aria-label="Players"
            className={inputClass}
            onChange={bind(setUsernames)}
            placeholder="Always on for: @pranto, @rizu"
            value={usernames}
          />
          <input
            aria-label="Description"
            className={inputClass}
            onChange={bind(setDescription)}
            placeholder="What it does"
            value={description}
          />
          <label className="flex items-center gap-2 text-sm font-bold">
            <input checked={enabled} onChange={onEnabled} type="checkbox" />{" "}
            Enabled
          </label>
          <div className="flex items-center gap-2">
            <SmallButton disabled={!key} tone="mint" type="submit">
              Save flag
            </SmallButton>
            {message ? (
              <span className="text-sm font-bold">{message}</span>
            ) : null}
          </div>
        </form>
      </Panel>
      <Panel title="Flags">
        <Table
          head={[
            "Key",
            "On",
            "Rollout",
            "Roles",
            "Named players",
            "Description",
            "",
          ]}
          rows={flags.map((flag) => [
            flag.key,
            flag.enabled ? "yes" : "no",
            `${flag.percentage}%`,
            flag.roles.join(", ") || "all",
            flag.userIds.length,
            flag.description ?? "",
            <RemoveFlag id={flag.id} key={flag.id} />,
          ])}
        />
        <p className="text-ink-muted text-xs font-semibold">
          In code: `useFlag("key")` from src/features/admin/use-flag.ts.
        </p>
      </Panel>
    </div>
  );
}
