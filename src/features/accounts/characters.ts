/**
 * Avatar characters players pick at sign-up. Ids are stored in the database,
 * so never rename one; add new ids instead.
 */
export const AVATAR_CHARACTERS = [
  { id: "fox", label: "Fox", sticker: "char-fox", tone: "tangerine" },
  { id: "bun", label: "Bun", sticker: "char-bun", tone: "bubblegum" },
  { id: "fox-smug", label: "Smug Fox", sticker: "face-fox-smug", tone: "sun" },
  {
    id: "bun-happy",
    label: "Happy Bun",
    sticker: "face-bun-happy",
    tone: "mint",
  },
  { id: "fox-cool", label: "Cool Fox", sticker: "face-fox-cool", tone: "sky" },
  {
    id: "bun-stars",
    label: "Star Bun",
    sticker: "face-bun-stars",
    tone: "grape",
  },
  { id: "fox-yell", label: "Loud Fox", sticker: "face-fox-yell", tone: "lime" },
  {
    id: "bun-wink",
    label: "Wink Bun",
    sticker: "face-bun-wink",
    tone: "coral",
  },
] as const;

export type AvatarCharacter = (typeof AVATAR_CHARACTERS)[number];
export type AvatarCharacterId = AvatarCharacter["id"];

export const AVATAR_CHARACTER_IDS = AVATAR_CHARACTERS.map(
  (character) => character.id
) as [AvatarCharacterId, ...AvatarCharacterId[]];

export function isAvatarCharacterId(value: string): value is AvatarCharacterId {
  return (AVATAR_CHARACTER_IDS as readonly string[]).includes(value);
}

export function getAvatarCharacter(id: AvatarCharacterId): AvatarCharacter {
  const found = AVATAR_CHARACTERS.find((character) => character.id === id);
  if (!found) {
    throw new Error(`Unknown avatar character: ${id}`);
  }
  return found;
}
