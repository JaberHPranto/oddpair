"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { vibrate } from "@/lib/feedback/haptics";
import { Sheet } from "./sheet";

function SheetLink({
  href,
  title,
  note,
  tone,
  glyph,
  onNavigate,
}: {
  href: "/games" | "/join";
  title: string;
  note: string;
  tone: string;
  glyph: string;
  onNavigate: () => void;
}) {
  return (
    <Link
      className="border-ink shadow-hard-sm flex items-center gap-3 rounded-[20px] border-3 bg-white p-3 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
      href={href}
      onClick={onNavigate}
    >
      <span
        aria-hidden="true"
        className={`border-ink font-display flex size-12 shrink-0 items-center justify-center rounded-2xl border-3 text-xl ${tone}`}
      >
        {glyph}
      </span>
      <span className="flex flex-col">
        <span className="font-heading text-lg font-extrabold">{title}</span>
        <span className="text-ink-soft text-sm font-semibold">{note}</span>
      </span>
    </Link>
  );
}

/** The raised centre "+" button and its sheet: Start a game / Join with code. */
export function NewGameButton() {
  const [open, setOpen] = useState(false);
  const show = useCallback(() => {
    vibrate("tap");
    setOpen(true);
  }, []);
  const hide = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="New game"
        className="border-ink bg-sun -mt-[30px] flex size-16 items-center justify-center rounded-full border-3 shadow-[0_0_0_4px_var(--color-paper)]"
        onClick={show}
        type="button"
      >
        <svg
          aria-hidden="true"
          fill="none"
          height="26"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="3.5"
          viewBox="0 0 24 24"
          width="26"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      <Sheet label="New game" onClose={hide} open={open}>
        <span className="text-xs font-extrabold tracking-[0.15em]">
          NEW GAME
        </span>
        <SheetLink
          glyph="▶"
          href="/games"
          note="Pick a game, then challenge a duo or invite someone new"
          onNavigate={hide}
          title="Start a game"
          tone="bg-coral"
        />
        <SheetLink
          glyph="#"
          href="/join"
          note="Got a 6-character code? Type it or scan the QR"
          onNavigate={hide}
          title="Join with code"
          tone="bg-sky"
        />
      </Sheet>
    </>
  );
}
