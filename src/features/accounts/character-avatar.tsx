import { Sticker } from "@/components/ui/sticker";
import { TONE_BG } from "@/components/ui/tones";
import { cn } from "@/lib/cn";
import type { AvatarCharacterId } from "./characters";
import { getAvatarCharacter } from "./characters";
import { AccessoryArt, PATTERN_STYLE } from "./look-art";
import type { Look } from "./looks";

/** A player's chosen character, with their unlocked pattern and accessory. */
export function CharacterAvatar({
  id,
  size = 48,
  look,
  className,
}: {
  id: AvatarCharacterId;
  size?: number;
  look?: Look | null;
  className?: string;
}) {
  const character = getAvatarCharacter(id);
  const accessory = look?.accessory ?? "none";
  return (
    <span
      className={cn("relative inline-block shrink-0", className)}
      style={{ width: size, height: size }}
    >
      <span
        className={cn(
          "border-ink block size-full overflow-hidden rounded-full border-3",
          TONE_BG[character.tone]
        )}
        style={PATTERN_STYLE[look?.pattern ?? "plain"]}
      >
        <Sticker decorative name={character.sticker} size={size} />
      </span>
      {accessory === "none" ? null : (
        <span
          className="absolute -top-[14%] -right-[14%] rotate-12"
          style={{ width: size * 0.5, height: size * 0.5 }}
        >
          <AccessoryArt id={accessory} size={size * 0.5} />
        </span>
      )}
    </span>
  );
}
