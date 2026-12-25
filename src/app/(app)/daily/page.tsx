import type { Metadata } from "next";
import { DailyList } from "@/features/daily/daily-list";

export const metadata: Metadata = { title: "Daily question" };

export default function DailyPage() {
  return <DailyList />;
}
