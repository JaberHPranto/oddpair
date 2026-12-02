"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { vibrate } from "@/lib/feedback/haptics";

interface Tab {
  href: Route;
  icon: ReactNode;
  label: string;
}

const iconProps = {
  fill: "none",
  height: 20,
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  strokeWidth: 2.5,
  viewBox: "0 0 24 24",
  width: 20,
} as const;

const LEFT_TABS: Tab[] = [
  {
    href: "/play",
    label: "Home",
    icon: (
      <svg aria-hidden="true" {...iconProps}>
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
      </svg>
    ),
  },
  {
    href: "/games",
    label: "Games",
    icon: (
      <svg aria-hidden="true" {...iconProps}>
        <rect height="12" rx="4" width="20" x="2" y="6" />
        <path d="M6 12h4M8 10v4M15 11h.01M18 13h.01" />
      </svg>
    ),
  },
];

const RIGHT_TABS: Tab[] = [
  {
    href: "/ranks",
    label: "Ranks",
    icon: (
      <svg aria-hidden="true" {...iconProps}>
        <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
      </svg>
    ),
  },
  {
    href: "/profile",
    label: "Profile",
    icon: (
      <svg aria-hidden="true" {...iconProps}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
    ),
  },
];

function tapFeedback() {
  vibrate("tap");
}

function TabLink({ tab, active }: { tab: Tab; active: boolean }) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-14 w-15 flex-col items-center justify-center gap-0.5 rounded-[18px] text-[10px] font-extrabold",
        active ? "text-ink bg-white" : "text-paper"
      )}
      href={tab.href}
      onClick={tapFeedback}
    >
      {tab.icon}
      {tab.label}
    </Link>
  );
}

/** Bottom 5-tab bar: Home · Games · New game (raised) · Ranks · Profile. */
export function TabBar() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav
      aria-label="Main"
      className="bg-ink fixed inset-x-[18px] bottom-4 z-40 mx-auto flex h-[68px] max-w-[420px] items-center justify-between rounded-[26px] px-2.5"
    >
      {LEFT_TABS.map((tab) => (
        <TabLink active={isActive(tab.href)} key={tab.href} tab={tab} />
      ))}
      <Link
        aria-label="New game"
        className="border-ink bg-sun -mt-[30px] flex size-16 items-center justify-center rounded-full border-3 shadow-[0_0_0_4px_var(--color-paper)]"
        href="/games"
        onClick={tapFeedback}
      >
        <svg
          aria-hidden="true"
          fill="none"
          height="26"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="3.5"
          viewBox="0 0 24 24"
          width="26"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </Link>
      {RIGHT_TABS.map((tab) => (
        <TabLink active={isActive(tab.href)} key={tab.href} tab={tab} />
      ))}
    </nav>
  );
}
