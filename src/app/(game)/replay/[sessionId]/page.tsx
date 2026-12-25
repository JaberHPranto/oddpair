import type { Metadata } from "next";
import { Suspense } from "react";
import { ReplayScreen } from "@/features/games/ui/replay-screen";

export const metadata: Metadata = { title: "Replay" };

export default function ReplayPage({
  params,
}: PageProps<"/replay/[sessionId]">) {
  return (
    <Suspense>
      {params.then(({ sessionId }) => (
        <ReplayScreen sessionId={sessionId} />
      ))}
    </Suspense>
  );
}
