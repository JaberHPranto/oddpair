import type { Metadata } from "next";
import { CreditsCard } from "@/features/credits/credits-card";
import { LooksCard } from "@/features/profile/looks-card";
import { ProfileData, ProfileExtras } from "@/features/profile/profile-extras";
import { SettingsCard } from "@/features/profile/settings-card";
import { ProfileHeader, SignOutButton } from "./profile-header";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-4">
      <ProfileHeader />
      <ProfileExtras />
      <LooksCard />

      <CreditsCard />

      <SettingsCard />
      <ProfileData />
      <SignOutButton />
    </div>
  );
}
