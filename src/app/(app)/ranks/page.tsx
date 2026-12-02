import type { Metadata } from "next";
import { ComingSoon } from "../coming-soon";

export const metadata: Metadata = { title: "Ranks" };

export default function RanksPage() {
  return <ComingSoon milestone="M4" sticker="duo-celebrate" title="RANKS" />;
}
