"use client";

import { useMutation, useQuery } from "convex/react";
import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useState } from "react";
import { Markdown } from "@/components/ui/markdown";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { errorText, inputClass, Panel, SmallButton, Table, when } from "./kit";

type Audience = "all" | "players" | "guests";

function toLocalInput(time: number) {
  const date = new Date(time - new Date().getTimezoneOffset() * 60_000);
  return date.toISOString().slice(0, 16);
}

function RemoveAnnouncement({ id }: { id: Id<"announcements"> }) {
  const remove = useMutation(api.admin.announcements.remove);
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

/** Announcements: markdown + image, audience, schedule, pin. */
export function AnnouncementsTab() {
  const list = useQuery(api.admin.announcements.list) ?? [];
  const save = useMutation(api.admin.announcements.save);
  const uploadUrl = useMutation(api.admin.announcements.uploadUrl);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [startsAt, setStartsAt] = useState(() => toLocalInput(Date.now()));
  const [endsAt, setEndsAt] = useState("");
  const [pinned, setPinned] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const onTitle = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setTitle(event.target.value),
    []
  );
  const onBody = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => setBody(event.target.value),
    []
  );
  const onAudience = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      setAudience(event.target.value as Audience),
    []
  );
  const onStart = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setStartsAt(event.target.value),
    []
  );
  const onEnd = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setEndsAt(event.target.value),
    []
  );
  const onPinned = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setPinned(event.target.checked),
    []
  );
  const onFile = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setFile(event.target.files?.[0] ?? null),
    []
  );

  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      try {
        let imageId: Id<"_storage"> | undefined;
        if (file) {
          if (file.size > 2 * 1024 * 1024 || !file.type.startsWith("image/")) {
            setMessage("Use an image under 2 MB");
            return;
          }
          const url = await uploadUrl({});
          const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": file.type },
            body: file,
          });
          imageId = ((await response.json()) as { storageId: Id<"_storage"> })
            .storageId;
        }
        await save({
          title,
          body,
          imageId,
          audience,
          startsAt: new Date(startsAt).getTime(),
          endsAt: endsAt ? new Date(endsAt).getTime() : undefined,
          pinned,
        });
        setMessage("Saved");
        setTitle("");
        setBody("");
        setFile(null);
      } catch (error) {
        setMessage(errorText(error));
      }
    },
    [audience, body, endsAt, file, pinned, save, startsAt, title, uploadUrl]
  );

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="New announcement">
        <form className="flex flex-col gap-2" onSubmit={submit}>
          <input
            aria-label="Title"
            className={inputClass}
            onChange={onTitle}
            placeholder="Title"
            value={title}
          />
          <textarea
            aria-label="Text (markdown)"
            className={`${inputClass} min-h-32`}
            onChange={onBody}
            placeholder="**Bold**, *italic*, [links](https://…), - lists"
            value={body}
          />
          <label className="text-sm font-bold">
            Image (optional){" "}
            <input
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={onFile}
              type="file"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
            <label>
              For{" "}
              <select
                className={inputClass}
                onChange={onAudience}
                value={audience}
              >
                <option value="all">Everyone</option>
                <option value="players">Signed-in players</option>
                <option value="guests">Guests</option>
              </select>
            </label>
            <label>
              From{" "}
              <input
                className={inputClass}
                onChange={onStart}
                type="datetime-local"
                value={startsAt}
              />
            </label>
            <label>
              Until{" "}
              <input
                className={inputClass}
                onChange={onEnd}
                type="datetime-local"
                value={endsAt}
              />
            </label>
            <label className="flex items-center gap-1">
              <input checked={pinned} onChange={onPinned} type="checkbox" /> Pin
            </label>
          </div>
          <div className="flex items-center gap-2">
            <SmallButton disabled={!(title && body)} tone="mint" type="submit">
              Publish
            </SmallButton>
            {message ? (
              <span className="text-sm font-bold">{message}</span>
            ) : null}
          </div>
        </form>
      </Panel>
      <Panel title="Preview">
        <h3 className="font-heading text-lg font-extrabold">
          {title || "Title"}
        </h3>
        <Markdown text={body || "Your text appears here."} />
      </Panel>
      <div className="lg:col-span-2">
        <Panel title="All announcements">
          <Table
            head={["Title", "For", "From", "Until", "Pinned", ""]}
            rows={list.map((row) => [
              row.title,
              row.audience,
              when(row.startsAt),
              row.endsAt ? when(row.endsAt) : "—",
              row.pinned ? "yes" : "",
              <RemoveAnnouncement id={row.id} key={row.id} />,
            ])}
          />
        </Panel>
      </div>
    </div>
  );
}
