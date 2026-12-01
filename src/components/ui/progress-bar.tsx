import { cn } from "@/lib/cn";
import type { Tone } from "./tones";
import { TONE_BG } from "./tones";

interface ProgressBarProps {
  className?: string;
  label: string;
  max: number;
  tone?: Tone;
  value: number;
}

export function ProgressBar({
  value,
  max,
  label,
  tone = "grape",
  className,
}: ProgressBarProps) {
  const clamped = Math.min(Math.max(value, 0), max);
  const percent = max > 0 ? (clamped / max) * 100 : 0;

  return (
    <div
      aria-label={label}
      aria-valuemax={max}
      aria-valuemin={0}
      aria-valuenow={clamped}
      className={cn(
        "border-ink bg-paper h-3.5 overflow-hidden rounded-full border-[2.5px]",
        className
      )}
      role="progressbar"
    >
      <div
        className={cn(
          "border-ink h-full",
          percent > 0 && percent < 100 && "border-r-[2.5px]",
          TONE_BG[tone]
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
