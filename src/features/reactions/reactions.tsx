"use client";

import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { useCallback, useEffect, useRef, useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { Sticker } from "@/components/ui/sticker";
import { vibrate } from "@/lib/feedback/haptics";
import { playSound } from "@/lib/feedback/sound";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { isStickerReaction, QUICK_REACTIONS, REACTION_PACKS } from "./stickers";

function ReactionGlyph({ value, size }: { value: string; size: number }) {
  if (isStickerReaction(value)) {
    return <Sticker decorative name={value} size={size} />;
  }
  return (
    <span aria-hidden="true" style={{ fontSize: size * 0.7, lineHeight: 1 }}>
      {value}
    </span>
  );
}

function TrayButton({
  value,
  onSend,
}: {
  value: string;
  onSend: (value: string) => void;
}) {
  const onClick = useCallback(() => onSend(value), [onSend, value]);
  const label = isStickerReaction(value) ? value.replace(/-/gu, " ") : value;
  return (
    <button
      aria-label={`Send ${label}`}
      className="border-ink flex aspect-square items-center justify-center rounded-2xl border-3 bg-white active:translate-y-[2px]"
      onClick={onClick}
      type="button"
    >
      <ReactionGlyph size={52} value={value} />
    </button>
  );
}

/** The 😊 button and its sticker tray. */
export function ReactionTray({ sessionId }: { sessionId: Id<"sessions"> }) {
  const send = useMutation(api.reactions.send);
  const enabledPacks = useQuery(api.reactions.packs) ?? ["duo", "mood"];
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const show = useCallback(() => setOpen(true), []);
  const hide = useCallback(() => setOpen(false), []);
  const onSend = useCallback(
    async (sticker: string) => {
      setOpen(false);
      vibrate("reaction");
      try {
        const result = await send({ sessionId, sticker });
        setNotice(result.ok ? null : result.message);
      } catch (error) {
        const message =
          error instanceof ConvexError
            ? (error.data as { message?: string }).message
            : null;
        setNotice(message ?? "Couldn't send that");
      }
    },
    [send, sessionId]
  );
  return (
    <>
      <button
        aria-label="Send a reaction"
        className="border-ink bg-sun shadow-hard-sm fixed right-5 bottom-6 z-20 flex size-14 items-center justify-center rounded-full border-3 text-2xl"
        onClick={show}
        type="button"
      >
        <span aria-hidden="true">😊</span>
      </button>
      {notice ? (
        <p
          className="bg-ink fixed bottom-24 left-1/2 z-20 -translate-x-1/2 rounded-full px-4 py-2 text-sm font-bold text-white"
          role="status"
        >
          {notice}
        </p>
      ) : null}
      <Sheet label="Reactions" onClose={hide} open={open}>
        <span className="text-xs font-extrabold tracking-[0.15em]">QUICK</span>
        <div className="grid grid-cols-4 gap-2">
          {QUICK_REACTIONS.map((value) => (
            <TrayButton key={value} onSend={onSend} value={value} />
          ))}
        </div>
        {REACTION_PACKS.filter((pack) => enabledPacks.includes(pack.id)).map(
          (pack) => (
            <div className="flex flex-col gap-2" key={pack.id}>
              <span className="text-xs font-extrabold tracking-[0.15em]">
                {pack.label.toUpperCase()}
              </span>
              <div className="grid grid-cols-4 gap-2">
                {pack.stickers.map((value) => (
                  <TrayButton key={value} onSend={onSend} value={value} />
                ))}
              </div>
            </div>
          )
        )}
      </Sheet>
    </>
  );
}

interface Pop {
  id: string;
  mine: boolean;
  sticker: string;
}

/** Pops up reactions as they arrive, with a sound and a buzz. */
export function ReactionPopper({
  sessionId,
  mySeat,
}: {
  sessionId: Id<"sessions">;
  mySeat: 0 | 1 | null;
}) {
  const recent = useQuery(api.reactions.recent, { sessionId });
  const seen = useRef<Set<string> | null>(null);
  const [pops, setPops] = useState<Pop[]>([]);

  useEffect(() => {
    if (!recent) {
      return;
    }
    if (seen.current === null) {
      // Don't replay reactions sent before the screen opened.
      seen.current = new Set(recent.map((row) => row.id));
      return;
    }
    const fresh = recent.filter((row) => !seen.current?.has(row.id)).reverse();
    if (fresh.length === 0) {
      return;
    }
    for (const row of fresh) {
      seen.current.add(row.id);
    }
    const incoming = fresh.some((row) => row.seat !== mySeat);
    if (incoming) {
      playSound("reaction");
      vibrate("reaction");
    }
    setPops((current) => [
      ...current,
      ...fresh.map((row) => ({
        id: row.id,
        sticker: row.sticker,
        mine: row.seat === mySeat,
      })),
    ]);
  }, [recent, mySeat]);

  useEffect(() => {
    if (pops.length === 0) {
      return;
    }
    const timer = setTimeout(
      () => setPops((current) => current.slice(1)),
      2300
    );
    return () => clearTimeout(timer);
  }, [pops]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-28 z-30 flex justify-center gap-4"
    >
      {pops.map((pop) => (
        <span
          className={`animate-reaction-pop ${pop.mine ? "opacity-70" : ""}`}
          key={pop.id}
        >
          <ReactionGlyph size={pop.mine ? 64 : 110} value={pop.sticker} />
          <span className="sr-only">
            {pop.mine ? "You sent" : "They sent"} a reaction
          </span>
        </span>
      ))}
    </div>
  );
}
