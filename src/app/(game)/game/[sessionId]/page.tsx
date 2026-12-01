import type { Metadata } from "next";
import { Suspense } from "react";
import { GameScreen } from "@/features/games/ui/play/game-screen";

export const metadata: Metadata = { title: "Game" };

export default function GamePage({ params }: PageProps<"/game/[sessionId]">) {
  return (
    <Suspense>
      {params.then(({ sessionId }) => (
        <GameScreen sessionId={sessionId} />
      ))}
    </Suspense>
  );
}
