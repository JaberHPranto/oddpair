import type { Metadata } from "next";
import { GameLibrary } from "@/features/games/ui/game-library";

export const metadata: Metadata = { title: "Games" };

export default function GamesPage() {
  return <GameLibrary />;
}
