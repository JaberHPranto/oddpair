import { hashSeed } from "../games/rng";

export interface Flag {
  enabled: boolean;
  key: string;
  percentage: number;
  roles: string[];
  userIds: string[];
}

/**
 * Whether a flag is on for a player: named players always get it; otherwise
 * the role must match (if any are listed) and the player must fall inside
 * the rollout percentage, which is stable per player and flag.
 */
export function flagOn(
  flag: Flag,
  user: { id: string | null; role: string }
): boolean {
  if (!flag.enabled) {
    return false;
  }
  if (user.id && flag.userIds.includes(user.id)) {
    return true;
  }
  if (flag.roles.length > 0 && !flag.roles.includes(user.role)) {
    return false;
  }
  const bucket = hashSeed(`${flag.key}:${user.id ?? "anon"}`) % 100;
  return bucket < flag.percentage;
}
