import type { Metadata } from "next";
import { ComingSoon } from "../coming-soon";

export const metadata: Metadata = { title: "Games" };

export default function GamesPage() {
  return <ComingSoon milestone="M2" sticker="duo-gaming" title="GAMES" />;
}
