import type { Metadata } from "next";
import { Suspense } from "react";
import { MemoryBook } from "@/features/duo/memory-book";

export const metadata: Metadata = { title: "Memory book" };

export default function BookRoute({ params }: PageProps<"/duo/[duoId]/book">) {
  return (
    <Suspense>
      {params.then(({ duoId }) => (
        <MemoryBook duoId={duoId} />
      ))}
    </Suspense>
  );
}
