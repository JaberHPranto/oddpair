"use client";

import { hasBackend } from "@/components/providers/convex-provider";
import { useViewer } from "@/features/accounts/use-viewer";
import { DataCard, DuoList, MyHighlights, StatsCard } from "./profile-sections";

function Live() {
  const state = useViewer();
  if (state.status !== "ready") {
    return null;
  }
  return (
    <>
      <StatsCard />
      <DuoList />
      <MyHighlights />
    </>
  );
}

/** Stats, duos and highlights (players only). */
export function ProfileExtras() {
  return hasBackend ? <Live /> : null;
}

/** Export and delete (players only). */
export function ProfileData() {
  return hasBackend ? <DataGate /> : null;
}

function DataGate() {
  const viewer = useViewer();
  return viewer.status === "ready" ? <DataCard /> : null;
}
