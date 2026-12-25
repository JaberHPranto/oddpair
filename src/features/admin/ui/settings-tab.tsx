"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import type { ChangeEvent } from "react";
import { useCallback, useState } from "react";
import { Toggle } from "@/components/ui/toggle";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { errorText, inputClass, Panel, SmallButton, Table, when } from "./kit";

type Field = FunctionReturnType<typeof api.admin.config.list>["fields"][number];

function toText(field: Field): string {
  if (field.kind === "list") {
    return (field.value as string[]).join(", ");
  }
  if (field.kind === "costs") {
    return JSON.stringify(field.value);
  }
  return String(field.value);
}

function fromText(field: Field, text: string): unknown {
  if (field.kind === "number") {
    return Number(text);
  }
  if (field.kind === "list") {
    return text
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return JSON.parse(text);
}

function FieldRow({ field }: { field: Field }) {
  const save = useMutation(api.admin.config.set);
  const [text, setText] = useState(toText(field));
  const [message, setMessage] = useState<string | null>(null);
  const onText = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setText(event.target.value),
    []
  );
  const submit = useCallback(async () => {
    try {
      await save({ key: field.key, value: fromText(field, text) });
      setMessage("Saved");
    } catch (error) {
      setMessage(errorText(error));
    }
  }, [field, save, text]);
  const onToggle = useCallback(
    async (next: boolean) => {
      try {
        await save({ key: field.key, value: next });
        setMessage("Saved");
      } catch (error) {
        setMessage(errorText(error));
      }
    },
    [field.key, save]
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed py-2">
      <div className="min-w-60 flex-1">
        <p className="font-extrabold">{field.label}</p>
        <p className="text-ink-muted text-xs font-semibold">{field.help}</p>
      </div>
      {field.kind === "boolean" ? (
        <Toggle
          checked={field.value === true}
          label={field.label}
          onCheckedChange={onToggle}
        />
      ) : (
        <div className="flex items-center gap-2">
          <input
            aria-label={field.label}
            className={`${inputClass} w-72`}
            onChange={onText}
            value={text}
          />
          <SmallButton onClick={submit} tone="mint">
            Save
          </SmallButton>
        </div>
      )}
      {message ? (
        <span className="w-full text-right text-xs font-bold">{message}</span>
      ) : null}
    </div>
  );
}

function RollbackButton({ id }: { id: Id<"configHistory"> }) {
  const rollback = useMutation(api.admin.config.rollback);
  const onClick = useCallback(
    () => rollback({ historyId: id }).catch(() => undefined),
    [id, rollback]
  );
  return <SmallButton onClick={onClick}>Undo</SmallButton>;
}

/** Schema-driven settings editor with history and rollback. */
export function SettingsTab() {
  const data = useQuery(api.admin.config.list);
  if (!data) {
    return <p className="font-bold">Loading…</p>;
  }
  return (
    <div className="flex flex-col gap-4">
      <Panel title="Settings">
        {data.fields.map((field) => (
          <FieldRow field={field} key={`${field.key}:${toText(field)}`} />
        ))}
      </Panel>
      <Panel title="Change history">
        <Table
          head={["When", "Setting", "From", "To", ""]}
          rows={data.history.map((entry) => [
            when(entry.at),
            entry.key,
            entry.previous === null
              ? "default"
              : JSON.stringify(entry.previous),
            JSON.stringify(entry.value),
            <RollbackButton id={entry.id} key={entry.id} />,
          ])}
        />
      </Panel>
    </div>
  );
}
