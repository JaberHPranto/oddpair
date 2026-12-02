"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { UpgradeButton } from "@/features/accounts/upgrade-button";
import { useViewer } from "@/features/accounts/use-viewer";
import { safeNext } from "@/lib/safe-next";

function GoogleMark() {
  return (
    <svg aria-hidden="true" height="20" viewBox="0 0 48 48" width="20">
      <path
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
        fill="#FFC107"
      />
      <path
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
        fill="#FF3D00"
      />
      <path
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
        fill="#4CAF50"
      />
      <path
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
        fill="#1976D2"
      />
    </svg>
  );
}

function SignInButton() {
  const { signIn } = useAuthActions();
  const state = useViewer();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (state.status === "ready") {
      router.replace(next);
    } else if (state.status === "needs-onboarding") {
      router.replace(`/welcome?next=${encodeURIComponent(next)}`);
    }
  }, [state.status, router, next]);

  const onClick = useCallback(async () => {
    setPending(true);
    try {
      await signIn("google", {
        redirectTo: `/welcome?next=${encodeURIComponent(next)}`,
      });
    } catch {
      setPending(false);
    }
  }, [signIn, next]);

  if (state.status === "guest") {
    return <UpgradeButton label="Continue with Google" />;
  }

  return (
    <Button
      block
      disabled={pending || state.status === "loading"}
      onClick={onClick}
      raised
      size="lg"
      tone="paper"
    >
      <GoogleMark />
      {pending ? "Opening Google…" : "Continue with Google"}
    </Button>
  );
}

export function GoogleSignIn() {
  if (!hasBackend) {
    return (
      <Button block disabled raised size="lg" tone="paper">
        <GoogleMark />
        Sign-in needs the backend
      </Button>
    );
  }
  return <SignInButton />;
}
