import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/chip";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ProfileHeader, SignOutButton } from "./profile-header";
import { SettingsPreview } from "./settings-preview";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-4">
      <ProfileHeader />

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

      <SignOutButton />
    </div>
  );
}
