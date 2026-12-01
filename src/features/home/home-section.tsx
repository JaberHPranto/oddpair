"use client";

import type { ReactNode } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { HomeFeed } from "./home-feed";

/** Live feed when the backend is set up; the static preview otherwise. */
export function HomeSection({ preview }: { preview: ReactNode }) {
  return hasBackend ? <HomeFeed /> : preview;
}
