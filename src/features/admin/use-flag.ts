"use client";

import { useQuery } from "convex/react";
import { hasBackend } from "@/components/providers/convex-provider";
import { api } from "../../../convex/_generated/api";

function useLiveFlag(key: string) {
  return (useQuery(api.flags.mine) ?? []).includes(key);
}

function usePreviewFlag() {
  return false;
}

/** Whether a feature flag is on for the signed-in player. */
export const useFlag: (key: string) => boolean = hasBackend
  ? useLiveFlag
  : usePreviewFlag;
