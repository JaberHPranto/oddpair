import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/chip";
import { IconButton } from "@/components/ui/icon-button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Sticker } from "@/components/ui/sticker";
import { SettingsPreview } from "./settings-preview";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center gap-3">
        <span className="border-ink bg-tangerine size-[72px] overflow-hidden rounded-full border-3">
          <Sticker decorative name="char-fox" size={72} />
        </span>
        <div className="flex flex-1 flex-col">
          <span className="font-heading text-[22px] font-extrabold">
            @pranto_fox
          </span>
          <span className="text-sm font-semibold">Fox player</span>
        </div>
        <IconButton label="Edit profile">
          <svg
            aria-hidden="true"
            fill="none"
            height="20"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
            viewBox="0 0 24 24"
            width="20"
          >
            <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
          </svg>
        </IconButton>
      </header>

      <Card className="flex flex-col gap-2 px-4 py-3.5" tone="sun">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-extrabold tracking-[0.15em]">
            AI CREDITS
          </span>
          <Pill tone="paper">+0 bonus</Pill>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-[38px] leading-none">20</span>
          <span className="font-extrabold">/ 20 this month</span>
        </div>
        <ProgressBar label="AI credits left this month" max={20} value={20} />
      </Card>

      <Card className="px-4 py-1" shadow="md" tone="paper">
        <SettingsPreview />
      </Card>
    </div>
  );
}
