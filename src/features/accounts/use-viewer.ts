"use client";

import { useConvexAuth, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../../convex/_generated/api";

type Viewer = NonNullable<FunctionReturnType<typeof api.users.viewer>>;

export type ViewerState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "needs-onboarding" }
  | { status: "ready"; viewer: Viewer };

/** Where the signed-in person is in the account flow. */
export function useViewer(): ViewerState {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const viewer = useQuery(api.users.viewer, isAuthenticated ? {} : "skip");

  if (isLoading || (isAuthenticated && viewer === undefined)) {
    return { status: "loading" };
  }
  if (!(isAuthenticated && viewer)) {
    return { status: "signed-out" };
  }
  if (viewer.kind === "player" && !viewer.onboarded) {
    return { status: "needs-onboarding" };
  }
  return { status: "ready", viewer };
}
