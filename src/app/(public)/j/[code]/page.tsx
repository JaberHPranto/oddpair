import type { Metadata } from "next";
import { Suspense } from "react";
import { InvitePage } from "@/features/invites/invite-page";

export const metadata: Metadata = {
  title: "You're invited",
  description: "Someone challenged you to a two-player game on OddPair.",
  robots: { index: false, follow: false },
};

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
