import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Sticker } from "@/components/ui/sticker";
import { OFFLINE_GAMES } from "@/features/games/offline-games";
import { GameGlyph } from "@/features/games/ui/game-glyph";

export const metadata: Metadata = { title: "Offline" };

/** Shown when a page can't load without a connection. */
export default function OfflinePage() {
  return (
    <div className="flex flex-col gap-5">
      <Card
        className="flex flex-col items-center gap-3 p-5 text-center"
        tone="sun"
      >
        <Sticker name="mood-sleepy" size={140} />
        <h1 className="font-display text-[30px] leading-none">
          You're offline
        </h1>
        <p className="font-semibold">
          Online games, invites and ranks come back when you reconnect.
          Meanwhile, play on one phone:
        </p>
      </Card>
      <ul className="flex flex-col gap-3">
        {OFFLINE_GAMES.map((game) => (
          <li key={game.id}>
            <Link
              className="border-ink shadow-hard-sm flex items-center gap-3 rounded-[20px] border-3 bg-white p-2.5"
              href={`/local/${game.id}`}
            >
              <GameGlyph game={game} size={52} />
              <span className="flex flex-col">
                <span className="font-heading font-extrabold">{game.name}</span>
                <span className="text-ink-soft text-sm font-semibold">
                  {game.tagline}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link className="py-3 text-center font-bold underline" href="/play">
        Try again
      </Link>
    </div>
  );
}
