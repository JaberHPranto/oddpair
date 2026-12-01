import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import type { Tone } from "./tones";
import { TONE_BG } from "./tones";

type IconButtonProps = Omit<ComponentProps<"button">, "aria-label"> & {
  /** Required: icon-only buttons need an accessible name. */
  label: string;
  tone?: Tone;
  size?: "md" | "lg";
};

export function IconButton({
  label,
  tone = "paper",
  size = "md",
  className,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      aria-label={label}
      className={cn(
        "border-ink inline-flex shrink-0 items-center justify-center rounded-full border-3",
        "active:translate-x-[2px] active:translate-y-[2px]",
        size === "md" ? "size-12" : "size-14",
        TONE_BG[tone],
        className
      )}
      type={type}
      {...props}
    />
  );
}
