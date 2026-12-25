import type { Metadata } from "next";
import { Suspense } from "react";
import { DuoPage } from "@/features/duo/duo-page";

export const metadata: Metadata = { title: "Duo" };

export default function DuoRoute({ params }: PageProps<"/duo/[duoId]">) {
  return (
    <Suspense>
      {params.then(({ duoId }) => (
        <DuoPage duoId={duoId} />
      ))}
    </Suspense>
  );
}
