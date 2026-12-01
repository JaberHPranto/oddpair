import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GAMES, getGame, isGameId } from "@/features/games/catalog";
import { GameSetup } from "@/features/games/ui/game-setup";

export function generateStaticParams() {
  return GAMES.filter((game) => game.playable).map((game) => ({
    gameId: game.id,
  }));
}

export async function generateMetadata({
  params,
}: PageProps<"/games/[gameId]">): Promise<Metadata> {
  const { gameId } = await params;
  return { title: isGameId(gameId) ? getGame(gameId).name : "Game" };
}

export default async function GameSetupPage({
  params,
}: PageProps<"/games/[gameId]">) {
  const { gameId } = await params;
  if (!(isGameId(gameId) && getGame(gameId).playable)) {
    notFound();
  }
  return <GameSetup gameId={gameId} />;
}
