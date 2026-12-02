"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation } from "convex/react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "../../../convex/_generated/api";
import { saveClaimToken } from "./guest-claim";

/** Guest → Google: keeps the guest's games by claiming them after sign-in. */
export function UpgradeButton({
  label = "Sign up to keep it",
}: {
  label?: string;
}) {
  const { signIn } = useAuthActions();
  const createClaim = useMutation(api.users.createGuestClaim);
  const [pending, setPending] = useState(false);

  const onClick = useCallback(async () => {
    setPending(true);
    try {
      const { token } = await createClaim({});
      saveClaimToken(token);
      await signIn("google", { redirectTo: "/welcome" });
    } catch {
      setPending(false);
    }
  }, [createClaim, signIn]);

  const text = pending ? "Opening Google…" : label;

  return (
    <Button
      block
      disabled={pending}
      onClick={onClick}
      raised
      size="lg"
      tone="paper"
    >
      {text}
    </Button>
  );
}
