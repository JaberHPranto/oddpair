"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Sticker } from "@/components/ui/sticker";
import { useViewer } from "./use-viewer";

function Loading() {
  return (
    <div
      className="flex min-h-[60dvh] flex-col items-center justify-center gap-3"
      role="status"
    >
      <Sticker decorative name="duo-loading" size={140} />
      <span className="font-heading font-bold">Loading…</span>
    </div>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const state = useViewer();
  const router = useRouter();

  useEffect(() => {
    if (state.status === "signed-out") {
      router.replace("/sign-in");
    } else if (state.status === "needs-onboarding") {
      router.replace("/welcome");
    }
  }, [state.status, router]);

  return state.status === "ready" ? children : <Loading />;
}

/**
 * Sends signed-out visitors to /sign-in and new players to /welcome.
 * Without a backend configured, shows the UI as a preview.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  return hasBackend ? <Gate>{children}</Gate> : children;
}
