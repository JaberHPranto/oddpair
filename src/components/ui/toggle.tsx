"use client";

import { useCallback } from "react";
import { cn } from "@/lib/cn";

interface ToggleProps {
  checked: boolean;
  className?: string;
  disabled?: boolean;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}

export function Toggle({
  checked,
  onCheckedChange,
  label,
  disabled,
  className,
}: ToggleProps) {
  const handleClick = useCallback(
    () => onCheckedChange(!checked),
    [checked, onCheckedChange]
  );
  return (
    <button
      aria-checked={checked}
      aria-label={label}
      className={cn(
        // The ::before layer grows the tap area to 44 px without changing the look.
        "border-ink relative inline-flex h-[30px] w-[52px] shrink-0 items-center rounded-full border-[2.5px] px-[3px] transition-colors before:absolute before:-inset-x-1 before:-inset-y-2 before:content-['']",
        checked ? "bg-mint justify-end" : "bg-sand justify-start",
        "disabled:opacity-40",
        className
      )}
      disabled={disabled}
      onClick={handleClick}
      role="switch"
      type="button"
    >
      <span className="border-ink size-5 rounded-full border-[2.5px] bg-white" />
    </button>
  );
}
