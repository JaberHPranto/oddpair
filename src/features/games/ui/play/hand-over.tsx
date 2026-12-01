"use client";

import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sticker } from "@/components/ui/sticker";

/** One-phone mode: hides the board while the phone changes hands. */
export function HandOver({
  name,
  seat,
  onReady,
}: {
  name: string;
  seat: 0 | 1;
  onReady: (seat: 0 | 1) => void;
}) {
  const onClick = useCallback(() => onReady(seat), [onReady, seat]);
  return (
    <Card
      className="mt-6 flex flex-col items-center gap-4 p-6 text-center"
      shadow="lg"
      tone="grape"
    >
      <Sticker name="duo-highfive" size={160} />
      <h2 className="font-display text-[28px] leading-none">
        Pass the phone to {name}
      </h2>
      <p className="font-semibold">
        No peeking! Tap when {name} is holding it.
      </p>
      <Button block onClick={onClick} raised size="lg" tone="ink">
        I'm {name}
      </Button>
    </Card>
  );
}
