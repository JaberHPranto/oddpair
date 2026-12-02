import { Sticker } from "@/components/ui/sticker";
import { TONE_BG } from "@/components/ui/tones";
import { cn } from "@/lib/cn";
import type { GameMeta } from "../catalog";

/** A game's sticker on its colour tile. */
export function GameGlyph({
  game,
  size = 56,
}: {
  game: GameMeta;
  size?: number;
}) {
  return (
    <span
      className={cn(
        "border-ink flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border-3",
        TONE_BG[game.tone]
      )}
      style={{ width: size, height: size }}
    >
      <Sticker decorative name={game.sticker} size={size} />
    </span>
  );
}
