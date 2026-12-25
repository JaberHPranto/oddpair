import type { Metadata } from "next";
import { Suspense } from "react";
import { getGame } from "@/features/games/catalog";
import { InvitePage } from "@/features/invites/invite-page";
import { serverQuery } from "@/lib/convex-server";
import { api } from "../../../../../convex/_generated/api";

/** "Pranto challenged you to Code Breaker" in chat previews. */
export async function generateMetadata({
  params,
}: PageProps<"/j/[code]">): Promise<Metadata> {
  const { code } = await params;
  const info = await serverQuery(api.invites.lookup, { code });
  const base: Metadata = { robots: { index: false, follow: false } };
  if (!(info && "gameId" in info && info.gameId)) {
    return {
      ...base,
      title: "You're invited",
      description: "Someone challenged you to a two-player game on OddPair.",
    };
  }
  const game = getGame(info.gameId);
  const title = `@${info.host?.displayName ?? "Someone"} challenged you to ${game.name}`;
  const description = `${game.tagline}. Tap to join, no account needed.`;
  return {
    ...base,
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function InviteRoute({ params }: PageProps<"/j/[code]">) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-[18px] pt-6 pb-10">
      <Suspense>
        {params.then(({ code }) => (
          <InvitePage code={code} />
        ))}
      </Suspense>
    </main>
  );
}
