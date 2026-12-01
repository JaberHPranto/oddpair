import Image from "next/image";
import { cn } from "@/lib/cn";

/** Every mascot image in `public/art`, keyed by a stable name. */
const STICKERS = {
  "duo-hey": "Fox and rabbit saying hey",
  "duo-wave": "Fox and rabbit waving",
  "duo-cheer": "Fox and rabbit cheering",
  "duo-thinking": "Fox and rabbit thinking",
  "duo-cards": "Fox and rabbit playing cards",
  "duo-detective": "Fox with a magnifying glass",
  "duo-laugh": "Fox and rabbit laughing",
  "duo-faceoff": "Fox and rabbit squaring up",
  "duo-highfive": "Fox and rabbit high-fiving",
  "duo-oops": "Fox shrugging, rabbit facepalming",
  "duo-celebrate": "Fox and rabbit celebrating",
  "duo-cozy": "Fox and rabbit sitting back to back",
  "duo-loading": "Fox and rabbit resting their chins",
  "duo-gaming": "Fox and rabbit with game controllers",
  "mood-grumpy": "Grumpy fox and rabbit",
  "mood-kiss": "Fox kissing rabbit",
  "mood-cry": "Fox and rabbit crying",
  "mood-shocked": "Shocked fox and rabbit",
  "mood-shades": "Fox and rabbit in sunglasses",
  "mood-confused": "Confused fox and rabbit",
  "mood-rage": "Furious fox and rabbit",
  "mood-blush": "Blushing fox and rabbit",
  "mood-sleepy": "Sleeping fox and rabbit",
  "mood-meh": "Unimpressed fox and rabbit",
  "mood-hype": "Hyped fox and rabbit",
  "mood-hug": "Fox hugging rabbit",
  "face-fox-smug": "Smug fox",
  "face-bun-happy": "Happy rabbit",
  "face-fox-angry": "Angry fox",
  "face-bun-shock": "Shocked rabbit",
  "face-fox-cool": "Fox in sunglasses",
  "face-bun-stars": "Starstruck rabbit",
  "face-fox-yell": "Yelling fox",
  "face-bun-wink": "Winking rabbit",
  "char-fox": "Fox",
  "char-bun": "Rabbit",
} as const;

export type StickerName = keyof typeof STICKERS;

interface StickerProps {
  className?: string;
  /** Decorative stickers are hidden from screen readers. */
  decorative?: boolean;
  name: StickerName;
  size: number;
}

export function Sticker({
  name,
  size,
  decorative = false,
  className,
}: StickerProps) {
  return (
    <Image
      alt={decorative ? "" : STICKERS[name]}
      aria-hidden={decorative || undefined}
      className={cn("object-contain", className)}
      height={size}
      src={`/art/${name}.webp`}
      width={size}
    />
  );
}
