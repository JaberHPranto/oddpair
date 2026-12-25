"use client";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import type { ReactNode } from "react";
import { GuestClaimer } from "@/features/accounts/guest-claimer";
import { SettingsSync } from "@/features/accounts/settings-sync";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const client = convexUrl ? new ConvexReactClient(convexUrl) : null;

/** False until `NEXT_PUBLIC_CONVEX_URL` is set; the UI then runs as a preview. */
export const hasBackend = client !== null;

/**
 * Wraps the app in Convex + Convex Auth once `NEXT_PUBLIC_CONVEX_URL` is set
 * (run `npx convex dev` to create a deployment). Until then the app renders
 * without a backend so the UI can be built and deployed on its own.
 */
export function ConvexClientProvider({ children }: { children: ReactNode }) {
  if (!client) {
    return children;
  }
  return (
    <ConvexAuthProvider client={client}>
      <GuestClaimer />
      <SettingsSync />
      {children}
    </ConvexAuthProvider>
  );
}
