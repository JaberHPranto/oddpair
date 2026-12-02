"use client";

import { useCallback } from "react";

/** − value + control for small integer settings. */
export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const down = useCallback(
    () => onChange(Math.max(min, value - 1)),
    [min, onChange, value]
  );
  const up = useCallback(
    () => onChange(Math.min(max, value + 1)),
    [max, onChange, value]
  );
  const button =
    "border-ink flex size-10 items-center justify-center rounded-full border-3 bg-white text-xl font-extrabold disabled:opacity-40";
  return (
    // biome-ignore lint/a11y/useSemanticElements: a spinbutton group, not a form fieldset
    <div aria-label={label} className="flex items-center gap-3" role="group">
      <button
        aria-label={`Fewer ${label.toLowerCase()}`}
        className={button}
        disabled={value <= min}
        onClick={down}
        type="button"
      >
        −
      </button>
      <output
        aria-live="polite"
        className="font-display w-6 text-center text-2xl"
      >
        {value}
      </output>
      <button
        aria-label={`More ${label.toLowerCase()}`}
        className={button}
        disabled={value >= max}
        onClick={up}
        type="button"
      >
        +
      </button>
    </div>
  );
}
