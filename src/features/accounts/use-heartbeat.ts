"use client";

import { useMutation } from "convex/react";
import { useEffect } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

const INTERVAL = 25_000;

/** Keeps presence fresh while the page is visible ("online", "in game"). */
export function useHeartbeat(sessionId?: Id<"sessions">) {
  const heartbeat = useMutation(api.presence.heartbeat);

  useEffect(() => {
    const beat = () => {
      if (document.visibilityState === "visible") {
        heartbeat({ sessionId }).catch(() => undefined);
      }
    };
    beat();
    const timer = setInterval(beat, INTERVAL);
    document.addEventListener("visibilitychange", beat);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, [heartbeat, sessionId]);
}
