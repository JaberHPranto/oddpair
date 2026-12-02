import { Sticker } from "@/components/ui/sticker";
import { TONE_BG } from "@/components/ui/tones";
import { cn } from "@/lib/cn";
import type { AvatarCharacterId } from "./characters";
import { getAvatarCharacter } from "./characters";

/** A player's chosen character in a round, outlined frame. */
export function CharacterAvatar({
  id,
  size = 48,
  className,
}: {
  id: AvatarCharacterId;
  size?: number;
  className?: string;
}) {
  const character = getAvatarCharacter(id);
  return (
    <span
      className={cn(
        "border-ink inline-block shrink-0 overflow-hidden rounded-full border-3",
        TONE_BG[character.tone],
        className
      )}
      style={{ width: size, height: size }}
    >
      <Sticker decorative name={character.sticker} size={size} />
    </span>
  );
}
