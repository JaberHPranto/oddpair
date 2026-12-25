import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Starburst } from "@/components/ui/starburst";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import { isAvatarCharacterId } from "@/features/accounts/characters";
import { getGame } from "@/features/games/catalog";
import { GameGlyph } from "@/features/games/ui/game-glyph";
import { serverQuery } from "@/lib/convex-server";
import { api } from "../../../../../convex/_generated/api";

export async function generateMetadata({
  params,
}: PageProps<"/s/[id]">): Promise<Metadata> {
  const { id } = await params;
  const share = await serverQuery(api.shares.get, { publicId: id });
  if (!share) {
    return {
      title: "Result not found",
      robots: { index: false, follow: false },
    };
  }
  const description = `${getGame(share.gameId).name} on OddPair. Two-player games you play with a link.`;
  return {
    title: share.title,
    description,
    alternates: { canonical: `/s/${id}` },
    openGraph: { title: share.title, description, type: "article" },
    twitter: { card: "summary_large_image", title: share.title, description },
    robots: { index: false, follow: true },
  };
}

async function Result({ params }: { params: PageProps<"/s/[id]">["params"] }) {
  const { id } = await params;
  const share = await serverQuery(api.shares.get, { publicId: id });
  if (!share) {
    notFound();
  }
  const game = getGame(share.gameId);
  return (
    <div className="flex flex-col gap-5">
      <Card
        className="relative flex flex-col items-center gap-3 p-6 text-center"
        shadow="lg"
        tone={game.tone}
      >
        <GameGlyph game={game} size={64} />
        <span className="font-extrabold">{game.name}</span>
        <div className="flex items-center gap-4">
          {share.characters.map((character, index) =>
            isAvatarCharacterId(character) ? (
              <span
                className="flex flex-col items-center gap-1"
                key={`${character}-${share.names[index]}`}
              >
                <CharacterAvatar id={character} size={64} />
                <span className="font-heading text-sm font-extrabold">
                  {share.names[index]}
                </span>
              </span>
            ) : null
          )}
        </div>
        <h1 className="font-display text-[32px] leading-tight">
          {share.title}
        </h1>
        {share.lines.map((line) => (
          <p className="font-semibold" key={line}>
            {line}
          </p>
        ))}
        <Starburst
          className="absolute -top-6 -right-3 rotate-12"
          lines={["GG!"]}
          tone="sun"
        />
      </Card>
      <Link
        className="border-ink bg-coral shadow-hard font-heading flex h-14 items-center justify-center rounded-full border-3 text-lg font-extrabold"
        href="/"
      >
        Play OddPair, it's free
      </Link>
    </div>
  );
}

/** Public result page, made only when a player taps Share. */
export default function SharePage({ params }: PageProps<"/s/[id]">) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-[18px] pt-8 pb-10">
      <Suspense fallback={<p className="text-center font-bold">Loading…</p>}>
        <Result params={params} />
      </Suspense>
    </main>
  );
}
