import { Card } from "@/components/ui/card";
import type { StickerName } from "@/components/ui/sticker";
import { Sticker } from "@/components/ui/sticker";

interface ComingSoonProps {
  milestone: string;
  sticker: StickerName;
  title: string;
}

/** Placeholder for tabs that land in later milestones. */
export function ComingSoon({ title, sticker, milestone }: ComingSoonProps) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-[40px] leading-none">{title}</h1>
      <Card
        className="flex flex-col items-center gap-3 p-6 text-center"
        tone="paper"
      >
        <Sticker name={sticker} size={180} />
        <p className="font-bold">Coming in {milestone}</p>
      </Card>
    </div>
  );
}
