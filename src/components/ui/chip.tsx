import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import type { Tone } from "./tones";
import { TONE_BG } from "./tones";

type ChipProps = ComponentProps<"button"> & {
  selected?: boolean;
  /** Background when not selected. Selected chips are always ink. */
  tone?: Tone;
};

/** Selectable pill used for filters and option pickers. */
export function Chip({
  selected = false,
  tone = "white",
  className,
  type = "button",
  ...props
}: ChipProps) {
  return (
    <button
      aria-pressed={selected}
      className={cn(
        "border-ink inline-flex h-10 shrink-0 items-center rounded-full border-3 px-4 text-sm font-bold",
        selected ? TONE_BG.ink : TONE_BG[tone],
        className
      )}
      type={type}
      {...props}
    />
  );
}

/** Non-interactive label pill (badges like "AI", "HOST", "GUEST"). */
export function Pill({
  tone = "paper",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "border-ink inline-flex items-center rounded-full border-2 px-2.5 py-0.5 text-xs font-extrabold tracking-wide",
        TONE_BG[tone],
        className
      )}
      {...props}
    />
  );
}
