import { getGame } from "@/features/games/catalog";
import { serverQuery } from "@/lib/convex-server";
import { OG_SIZE, ogCard } from "@/lib/og";
import { api } from "../../../../../convex/_generated/api";

export const alt = "You're invited to a game on OddPair";
export const size = OG_SIZE;
export const contentType = "image/png";

const TONES: Record<string, string> = {
  coral: "#ff5e5b",
  sun: "#ffd23f",
  mint: "#2ec4a6",
  sky: "#5b8def",
  grape: "#9b7bea",
  bubblegum: "#ff8fb1",
  tangerine: "#ff8a3d",
  lime: "#c7ea6b",
};

export default async function Image({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const info = await serverQuery(api.invites.lookup, { code });
  if (
    !info ||
    info.status === "not-found" ||
    !("gameId" in info) ||
    !info.gameId
  ) {
    return ogCard({
      kicker: "OddPair",
      title: "You're invited to a game",
      subtitle: "Two players, one link.",
    });
  }
  const game = getGame(info.gameId);
  const host = info.host?.displayName ?? "Someone";
  return ogCard({
    kicker: `@${host} challenged you to`,
    title: game.name,
    subtitle: game.tagline,
    art: "duo-faceoff",
    tone: TONES[game.tone] ?? "#ffd23f",
  });
}
