import type { Metadata } from "next";
import { Suspense } from "react";
import { DailyDuo } from "@/features/daily/daily-duo";

export const metadata: Metadata = { title: "Daily question" };

export default function DailyDuoPage({ params }: PageProps<"/daily/[duoId]">) {
  return (
    <Suspense>
      {params.then(({ duoId }) => (
        <DailyDuo duoId={duoId} />
      ))}
    </Suspense>
  );
}
