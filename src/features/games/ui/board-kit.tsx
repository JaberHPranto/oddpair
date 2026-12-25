"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { vibrate } from "@/lib/feedback/haptics";
import { playSound } from "@/lib/feedback/sound";

/** "Waiting for them…" card used by every board. */
export function WaitingCard({ children }: { children: ReactNode }) {
  return (
    <Card className="font-heading p-4 text-center font-extrabold" tone="paper">
      {children}
    </Card>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-xs font-extrabold tracking-[0.15em]">{children}</h2>
  );
}

/** Sends a move with tap feedback; shows the error inline. */
export function useSend(onMove: (payload: unknown) => Promise<string | null>) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const send = useCallback(
    async (payload: unknown) => {
      setPending(true);
      setError(null);
      const problem = await onMove(payload);
      setPending(false);
      if (problem) {
        setError(problem);
        vibrate("error");
        return false;
      }
      playSound("tap");
      return true;
    },
    [onMove]
  );
  return { send, error, pending };
}

export function ErrorLine({ error }: { error: string | null }) {
  return error ? (
    <p className="text-coral-text text-sm font-extrabold" role="alert">
      {error}
    </p>
  ) : null;
}

/** A big tappable option (answers, This or That). */
export function OptionButton({
  label,
  index,
  selected,
  tone,
  disabled,
  onPick,
}: {
  label: string;
  index: number;
  selected?: boolean;
  tone?: "right" | "wrong" | null;
  disabled?: boolean;
  onPick: (index: number) => void;
}) {
  const onClick = useCallback(() => onPick(index), [index, onPick]);
  return (
    <button
      aria-pressed={selected}
      className={cn(
        "border-ink font-heading min-h-14 rounded-[18px] border-3 px-4 py-3 text-left text-[17px] font-extrabold",
        "active:translate-y-[2px] disabled:active:translate-y-0",
        selected ? "bg-sun shadow-hard-sm" : "bg-white",
        tone === "right" && "bg-mint",
        tone === "wrong" && "bg-coral/60"
      )}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
}

/** Number entry used by Higher or Lower. */
export function NumberEntry({
  max,
  label,
  min = 1,
  pending,
  onSubmit,
}: {
  max: number;
  min?: number;
  label: string;
  pending: boolean;
  onSubmit: (value: number) => void;
}) {
  const [value, setValue] = useState("");
  const number = Number(value);
  const valid =
    value !== "" && Number.isInteger(number) && number >= min && number <= max;
  const onChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setValue(event.target.value.replace(/\D/gu, "").slice(0, 4));
  }, []);
  const submit = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      if (valid) {
        onSubmit(number);
        setValue("");
      }
    },
    [number, onSubmit, valid]
  );
  return (
    <form className="flex gap-2" onSubmit={submit}>
      <input
        aria-label={`Number from ${min} to ${max}`}
        className="border-ink font-display h-14 min-w-0 flex-1 rounded-full border-3 bg-white px-5 text-2xl outline-none"
        inputMode="numeric"
        onChange={onChange}
        placeholder={`${min}–${max}`}
        value={value}
      />
      <Button
        disabled={!valid || pending}
        raised
        size="lg"
        tone="coral"
        type="submit"
      >
        {label}
      </Button>
    </form>
  );
}

/** Seconds left on a client-side turn timer; calls `onExpire` once. */
export function useTurnTimer(
  seconds: number,
  key: string,
  active: boolean,
  onExpire: () => void
) {
  const [left, setLeft] = useState(seconds);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` restarts the timer for each new turn
  useEffect(() => {
    setLeft(seconds);
    if (!(active && seconds > 0)) {
      return;
    }
    const started = Date.now();
    let fired = false;
    const timer = setInterval(() => {
      const remaining = Math.max(
        0,
        seconds - Math.floor((Date.now() - started) / 1000)
      );
      setLeft(remaining);
      if (remaining === 0 && !fired) {
        fired = true;
        onExpire();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [seconds, key, active, onExpire]);
  return left;
}
