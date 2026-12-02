"use client";

import { useMutation } from "convex/react";
import { useEffect } from "react";
import { api } from "../../../convex/_generated/api";
import { takeClaimToken } from "./guest-claim";
import { useViewer } from "./use-viewer";

let claimed = false;

/** Once a former guest is signed in with Google, moves their games over. */
export function GuestClaimer() {
  const state = useViewer();
  const claim = useMutation(api.users.claimGuest);

  useEffect(() => {
    if (
      claimed ||
      (state.status !== "ready" && state.status !== "needs-onboarding")
    ) {
      return;
    }
    claimed = true;
    const token = takeClaimToken();
    if (token) {
      claim({ token }).catch(() => undefined);
    }
  }, [state.status, claim]);

  return null;
}
