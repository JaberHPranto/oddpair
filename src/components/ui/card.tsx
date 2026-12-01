import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import type { Tone } from "./tones";
import { TONE_BG } from "./tones";

type CardProps = ComponentProps<"div"> & {
  tone?: Tone;
  /** Hard offset shadow size. */
  shadow?: "none" | "sm" | "md" | "lg";
};

const SHADOW = {
  none: "",
  sm: "shadow-hard-sm",
  md: "shadow-hard",
  lg: "shadow-hard-lg",
} as const;

export function Card({
  tone = "paper",
  shadow = "md",
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-card border-ink border-3",
        TONE_BG[tone],
        SHADOW[shadow],
        className
      )}
      {...props}
    />
  );
}
