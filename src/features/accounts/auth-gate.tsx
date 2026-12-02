"use client";

import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Card } from "@/components/ui/card";
import { Sticker } from "@/components/ui/sticker";
import { UpgradeButton } from "./upgrade-button";
import { useHeartbeat } from "./use-heartbeat";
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

/** Guests only get the game they were invited to; everything else asks them to sign up. */
function GuestWall() {
  return (
    <Card
      className="mt-10 flex flex-col items-center gap-4 p-6 text-center"
      tone="paper"
    >
      <Sticker name="duo-wave" size={150} />
      <h1 className="font-display text-[28px] leading-none">You're a guest</h1>
      <p className="font-semibold">
        Guests can play the game they were invited to. Sign up with Google to
        start your own games, keep your scores and climb the ranks. Your games
        come with you.
      </p>
      <UpgradeButton label="Sign up with Google" />
    </Card>
  );
}

function Heartbeat() {
  useHeartbeat();
  return null;
}

function Gate({
  children,
  allowGuests,
}: {
  children: ReactNode;
  allowGuests: boolean;
}) {
  const state = useViewer();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (state.status === "signed-out") {
      router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
    } else if (state.status === "needs-onboarding") {
      router.replace(`/welcome?next=${encodeURIComponent(pathname)}`);
    }
  }, [state.status, router, pathname]);

  if (state.status === "guest") {
    return allowGuests ? (
      <>
        <Heartbeat />
        {children}
      </>
    ) : (
      <GuestWall />
    );
  }
  if (state.status === "ready") {
    return (
      <>
        <Heartbeat />
        {children}
      </>
    );
  }
  return <Loading />;
}

/**
 * Sends signed-out visitors to /sign-in and new players to /welcome.
 * Guests only pass where `allowGuests` is set (their game screen).
 * Without a backend configured, shows the UI as a preview.
 */
export function AuthGate({
  children,
  allowGuests = false,
}: {
  children: ReactNode;
  allowGuests?: boolean;
}) {
  return hasBackend ? (
    <Gate allowGuests={allowGuests}>{children}</Gate>
  ) : (
    children
  );
}
