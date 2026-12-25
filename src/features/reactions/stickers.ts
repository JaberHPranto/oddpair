import type { StickerName } from "../../components/ui/sticker";

/** Reaction tray: quick emoji plus the Duo and Mood sticker packs. */
export const QUICK_REACTIONS = [
  "😂",
  "🔥",
  "👏",
  "😮",
  "❤️",
  "😭",
  "🤔",
  "😈",
] as const;

export const REACTION_PACKS: {
  id: "duo" | "mood";
  label: string;
  stickers: readonly StickerName[];
}[] = [
  {
    id: "duo",
    label: "Duo",
    stickers: [
      "duo-hey",
      "duo-cheer",
      "duo-laugh",
      "duo-highfive",
      "duo-oops",
      "duo-celebrate",
      "duo-faceoff",
      "duo-thinking",
    ],
  },
  {
    id: "mood",
    label: "Mood",
    stickers: [
      "mood-grumpy",
      "mood-kiss",
      "mood-cry",
      "mood-shocked",
      "mood-shades",
      "mood-rage",
      "mood-blush",
      "mood-hype",
      "mood-hug",
      "mood-sleepy",
    ],
  },
];

const ALL = new Set<string>([
  ...QUICK_REACTIONS,
  ...REACTION_PACKS.flatMap((pack) => pack.stickers),
]);

export function isReaction(value: string): boolean {
  return ALL.has(value);
}

export function isStickerReaction(value: string): value is StickerName {
  return (
    !(QUICK_REACTIONS as readonly string[]).includes(value) && ALL.has(value)
  );
}
