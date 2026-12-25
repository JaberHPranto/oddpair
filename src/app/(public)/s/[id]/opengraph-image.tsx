import { getGame } from "@/features/games/catalog";
import { serverQuery } from "@/lib/convex-server";
import { OG_SIZE, ogCard } from "@/lib/og";
import { api } from "../../../../../convex/_generated/api";

export const alt = "A game result on OddPair";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const share = await serverQuery(api.shares.get, { publicId: id });
  if (!share) {
    return ogCard({
      kicker: "OddPair",
      title: "Two-player games",
      subtitle: "This result isn't shared anymore.",
    });
  }
  return ogCard({
    kicker: getGame(share.gameId).name,
    title: share.title,
    subtitle: share.lines[0]?.slice(0, 70),
    art: "duo-celebrate",
  });
}
