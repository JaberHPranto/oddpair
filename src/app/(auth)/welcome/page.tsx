import type { Metadata } from "next";
import { Suspense } from "react";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Welcome" };

export default function WelcomePage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-[32px] leading-none">Make it yours</h1>
        <p className="text-ink-soft font-semibold">
          Pick a username and a character. This is what other players see. Your
          Google name, email and photo stay private.
        </p>
      </header>
      <Suspense>
        <OnboardingForm />
      </Suspense>
    </div>
  );
}
