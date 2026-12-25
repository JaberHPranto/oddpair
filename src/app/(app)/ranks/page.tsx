import type { Metadata } from "next";
import { RanksBoard } from "@/features/ranks/ranks-board";

export const metadata: Metadata = { title: "Ranks" };

export default function RanksPage() {
  return <RanksBoard />;
}
