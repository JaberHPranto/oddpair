import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGame, isGameId } from "@/features/games/catalog";
import { OFFLINE_GAMES } from "@/features/games/offline-games";
import { LocalGame } from "@/features/games/ui/local-game";

export function generateStaticParams() {
  return OFFLINE_GAMES.map((game) => ({ gameId: game.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/local/[gameId]">): Promise<Metadata> {
  const { gameId } = await params;
  return {
    title: isGameId(gameId)
      ? `${getGame(gameId).name} · one phone`
      : "One phone",
  };
}

export default async function LocalGamePage({
  params,
}: PageProps<"/local/[gameId]">) {
  const { gameId } = await params;
  if (!(isGameId(gameId) && OFFLINE_GAMES.some((game) => game.id === gameId))) {
    notFound();
  }
  return <LocalGame gameId={gameId} />;
}
