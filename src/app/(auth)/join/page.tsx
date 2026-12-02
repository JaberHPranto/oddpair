import type { Metadata } from "next";
import { JoinWithCode } from "@/features/invites/join-with-code";

export const metadata: Metadata = { title: "Join with code" };

export default function JoinPage() {
  return <JoinWithCode />;
}
