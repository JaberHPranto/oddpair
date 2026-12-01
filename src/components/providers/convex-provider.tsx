"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import type { ReactNode } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const client = convexUrl ? new ConvexReactClient(convexUrl) : null;

/**
 * Wraps the app in a Convex client once `NEXT_PUBLIC_CONVEX_URL` is set
 * (run `npx convex dev` to create a deployment). Until then the app renders
 * without a backend so the UI can be built and deployed on its own.
 */
export function ConvexClientProvider({ children }: { children: ReactNode }) {
  if (!client) {
    return children;
  }
  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}
