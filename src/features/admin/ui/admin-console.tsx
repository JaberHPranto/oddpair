"use client";

import type { Route } from "next";
import Link from "next/link";
import type { ComponentType } from "react";
import { useCallback, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { useViewer } from "@/features/accounts/use-viewer";
import { cn } from "@/lib/cn";
import { AbuseTab } from "./abuse-tab";
import { AiTab } from "./ai-tab";
import { AnnouncementsTab } from "./announcements-tab";
import { AuditTab } from "./audit-tab";
import { ContentTab } from "./content-tab";
import { FlagsTab } from "./flags-tab";
import { GamesTab } from "./games-tab";
import { OverviewTab } from "./overview-tab";
import { SettingsTab } from "./settings-tab";
import { UsersTab } from "./users-tab";

const TABS: { id: string; label: string; Component: ComponentType }[] = [
  { id: "overview", label: "Overview", Component: OverviewTab },
  { id: "users", label: "Users & credits", Component: UsersTab },
  { id: "ai", label: "AI costs", Component: AiTab },
  { id: "games", label: "Games & words", Component: GamesTab },
  { id: "settings", label: "Settings", Component: SettingsTab },
  { id: "content", label: "Questions", Component: ContentTab },
  { id: "abuse", label: "Abuse & moderation", Component: AbuseTab },
  { id: "flags", label: "Feature flags", Component: FlagsTab },
  { id: "announcements", label: "Announcements", Component: AnnouncementsTab },
  { id: "audit", label: "Audit log", Component: AuditTab },
];

function TabButton({
  id,
  label,
  current,
  onPick,
}: {
  id: string;
  label: string;
  current: string;
  onPick: (id: string) => void;
}) {
  const onClick = useCallback(() => onPick(id), [id, onPick]);
  return (
    <button
      aria-current={current === id ? "page" : undefined}
      className={cn(
        "rounded-full px-3 py-1.5 text-left text-sm font-extrabold",
        current === id ? "bg-ink text-white" : "hover:bg-ink/10"
      )}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
}

function Console() {
  const [tab, setTab] = useState("overview");
  const Current =
    TABS.find((entry) => entry.id === tab)?.Component ?? OverviewTab;
  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <nav
        aria-label="Admin sections"
        className="flex shrink-0 flex-wrap gap-1 lg:w-52 lg:flex-col"
      >
        {TABS.map((entry) => (
          <TabButton
            current={tab}
            id={entry.id}
            key={entry.id}
            label={entry.label}
            onPick={setTab}
          />
        ))}
      </nav>
      <div className="min-w-0 flex-1">
        <Current />
      </div>
    </div>
  );
}

function Gate() {
  const state = useViewer();
  if (state.status === "loading") {
    return <p className="font-bold">Loading…</p>;
  }
  if (state.status !== "ready" || state.viewer.role !== "superuser") {
    return (
      <p className="font-bold">
        This area is for the super user.{" "}
        <Link className="underline" href={"/play" as Route}>
          Back to the app
        </Link>
      </p>
    );
  }
  return <Console />;
}

/** Super-user console. Every server function checks the role again. */
export function AdminConsole() {
  return (
    <main className="mx-auto max-w-7xl p-4 md:p-6">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-3xl">OddPair admin</h1>
        <Link className="font-bold underline" href={"/play" as Route}>
          Back to app
        </Link>
      </header>
      {hasBackend ? (
        <Gate />
      ) : (
        <p className="font-bold">The admin console needs the backend.</p>
      )}
    </main>
  );
}
