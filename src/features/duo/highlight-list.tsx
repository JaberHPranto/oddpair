"use client";

import { useMutation, useQuery } from "convex/react";
import type { Route } from "next";
import Link from "next/link";
import type { ChangeEvent } from "react";
import { useCallback, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { vibrate } from "@/lib/feedback/haptics";
import { shrinkImage } from "@/lib/images/shrink";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

function RemoveButton({ id }: { id: Id<"highlights"> }) {
  const remove = useMutation(api.highlights.remove);
  const onClick = useCallback(
    () => remove({ highlightId: id }).catch(() => undefined),
    [id, remove]
  );
  return (
    <button
      className="text-ink-muted py-2 text-xs font-bold underline"
      onClick={onClick}
      type="button"
    >
      Remove
    </button>
  );
}

/** Add, change or remove the photo on a highlight. */
function PhotoControls({
  id,
  hasPhoto,
}: {
  id: Id<"highlights">;
  hasPhoto: boolean;
}) {
  const uploadUrl = useMutation(api.highlights.photoUploadUrl);
  const attach = useMutation(api.highlights.attachPhoto);
  const removePhoto = useMutation(api.highlights.removePhoto);
  const input = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = useCallback(() => input.current?.click(), []);
  const onFile = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) {
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const photo = await shrinkImage(file);
        const url = await uploadUrl({ highlightId: id });
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": photo.type },
          body: photo,
        });
        if (!response.ok) {
          throw new Error("Upload failed");
        }
        const { storageId } = (await response.json()) as {
          storageId: Id<"_storage">;
        };
        await attach({ highlightId: id, storageId });
      } catch {
        vibrate("error");
        setError("Couldn't add that photo. Try a JPEG or PNG.");
      } finally {
        setBusy(false);
      }
    },
    [attach, id, uploadUrl]
  );
  const remove = useCallback(
    () => removePhoto({ highlightId: id }).catch(() => undefined),
    [id, removePhoto]
  );

  let label = hasPhoto ? "Change photo" : "Add photo";
  if (busy) {
    label = "Adding…";
  }
  return (
    <>
      <input
        accept="image/jpeg,image/png,image/webp,image/heic"
        className="hidden"
        onChange={onFile}
        ref={input}
        type="file"
      />
      <button
        className="py-2 text-xs font-bold underline disabled:opacity-50"
        disabled={busy}
        onClick={pick}
        type="button"
      >
        {label}
      </button>
      {hasPhoto ? (
        <button
          className="py-2 text-xs font-bold underline"
          onClick={remove}
          type="button"
        >
          Remove photo
        </button>
      ) : null}
      {error ? (
        <span className="text-coral-text w-full text-xs font-bold" role="alert">
          {error}
        </span>
      ) : null}
    </>
  );
}

/** Saved moments, optionally only those with one partner. */
export function HighlightList({
  partnerId,
  title,
}: {
  partnerId?: Id<"users">;
  title: string;
}) {
  const items =
    useQuery(api.highlights.mine, partnerId ? { partnerId } : {}) ?? [];
  if (items.length === 0) {
    return null;
  }
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-xs font-extrabold tracking-[0.15em]">{title}</h2>
      {items.map((item) => (
        <Card
          className="flex flex-col gap-1 p-3"
          key={item.id}
          shadow="sm"
          tone="white"
        >
          {item.photoUrl ? (
            // biome-ignore lint/performance/noImgElement: Convex storage URLs, already resized on upload
            <img
              alt={`Saved moment: ${item.title}`}
              className="border-ink mb-1 aspect-[4/3] w-full rounded-xl border-3 object-cover"
              height={300}
              loading="lazy"
              src={item.photoUrl}
              width={400}
            />
          ) : null}
          <span className="font-heading font-extrabold">⭐ {item.title}</span>
          {item.lines.map((line) => (
            <span className="text-sm" key={line}>
              {line}
            </span>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <span className="text-ink-muted text-xs font-bold">
              {new Date(item.at).toLocaleDateString()}
            </span>
            <span className="flex flex-wrap gap-x-3">
              <PhotoControls hasPhoto={Boolean(item.photoUrl)} id={item.id} />
              <Link
                className="py-2 text-xs font-bold underline"
                href={`/replay/${item.sessionId}` as Route}
              >
                Replay
              </Link>
              <RemoveButton id={item.id} />
            </span>
          </div>
        </Card>
      ))}
    </section>
  );
}
